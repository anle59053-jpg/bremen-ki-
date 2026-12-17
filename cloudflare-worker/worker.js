/* =====================================================================
 *  Cloudflare Worker: Formular-Proxy → Telegram (AG KI Bremen)
 * ---------------------------------------------------------------------
 *  Der Bot-Token liegt NUR hier als Secret, nie im Website-Code.
 *  Einrichtung (Cloudflare-Dashboard → Workers & Pages → Create → Worker):
 *    1. Diesen Code einfügen → Deploy.
 *    2. Settings → Variables and Secrets:
 *         TELEGRAM_BOT_TOKEN  (Secret)  Token von @BotFather
 *         TELEGRAM_CHAT_ID    (Secret)  eigene Chat-ID
 *         ALLOWED_ORIGINS     (Text, optional) kommagetrennt, Standard unten
 *    3. Worker-URL in assets/js/main.js → CONFIG.PROXY_URL eintragen
 *       und in der CSP (connect-src) aller 3 Seiten ergänzen.
 * ===================================================================== */

const DEFAULT_ORIGINS = 'https://anle59053-jpg.github.io';
const LIMITS = { name: 120, company: 160, contact: 200, callback: 80, industry: 80, size: 40, tasks: 400, hours: 10, estimate: 20, task: 2200, page: 200 };   // Summe < 4096 (Telegram-Limit)
const RATE = { max: 5, windowMs: 10 * 60 * 1000 };   // pro IP, best effort (Speicher je Worker-Instanz)
const hits = new Map();

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '');

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < RATE.windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();               // Speicher begrenzen
  return list.length > RATE.max;
}

export default {
  async fetch(req, env) {
    const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const reply = (status, ok, error) => new Response(JSON.stringify(error ? { ok, error } : { ok }), {
      status, headers: { ...cors, 'Content-Type': 'application/json' }
    });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return reply(405, false, 'method');
    if (!allowed.includes(origin)) return reply(403, false, 'origin');
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return reply(500, false, 'config');

    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (rateLimited(ip)) return reply(429, false, 'rate');

    const raw = await req.text();
    if (raw.length > 20000) return reply(413, false, 'size');
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, false, 'json'); }
    if (!body || typeof body !== 'object') return reply(400, false, 'json');

    if (clean(body.website, 200)) return reply(200, true);   // Honeypot: Bot glauben lassen, es hätte geklappt

    const d = {};
    for (const [k, max] of Object.entries(LIMITS)) d[k] = clean(body[k], max);
    if (String(body.task || '').trim().length > LIMITS.task) d.task += ' … (обрезано, полный текст уточнить у клиента)';
    if (!d.name || !d.contact) return reply(400, false, 'fields');

    const when = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' });
    const text =
      `🚀 <b>Новая заявка с сайта AG KI • Bremen</b>\n` +
      `🕒 ${esc(when)}\n\n` +
      `👤 <b>Имя:</b> ${esc(d.name)}\n` +
      `🏢 <b>Компания:</b> ${esc(d.company || '–')}\n` +
      `📬 <b>Контакт:</b> ${esc(d.contact)}\n` +
      `⏰ <b>Перезвонить:</b> ${esc(d.callback || '–')}\n\n` +
      `🏷 <b>Ниша:</b> ${esc(d.industry || '–')}${d.size ? ` · ${esc(d.size)} сотрудников` : ''}\n` +
      `⏳ <b>Задачи:</b> ${esc(d.tasks || '–')}\n` +
      `📊 <b>Объём:</b> ${esc(d.hours || '–')} ч/нед. → ≈ ${esc(d.estimate || '–')} ч/год автоматизируемо\n\n` +
      `📝 <b>Сообщение:</b>\n${esc(d.task || '–')}\n\n` +
      `🌐 ${esc(d.page || origin)}`;

    let tg;
    try {
      tg = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true })
      });
    } catch { return reply(502, false, 'telegram'); }
    const json = await tg.json().catch(() => ({}));
    if (!tg.ok || !json.ok) return reply(502, false, 'telegram');
    return reply(200, true);
  }
};
