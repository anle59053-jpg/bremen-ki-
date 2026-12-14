/* =====================================================================
 *  KONFIGURATION – hier anpassen
 * ---------------------------------------------------------------------
 *  TELEGRAM_BOT_TOKEN : Token von @BotFather (z. B. "123456:ABC-DEF...")
 *  CHAT_ID            : Ihre Chat-ID (z. B. über @userinfobot ermitteln)
 *  FALLBACK_EMAIL     : Empfänger für den mailto:-Fallback
 *
 *  ⚠ ACHTUNG: GitHub Pages ist rein statisch. Der Bot-Token ist im
 *  Quelltext für jeden sichtbar. Verwenden Sie einen EIGENEN Bot nur
 *  für Website-Anfragen (keine weiteren Rechte, in keiner Gruppe).
 *  Bei Missbrauch: Token über @BotFather → /revoke neu erzeugen.
 *  Sicherere Variante: Proxy (z. B. Cloudflare Worker) → PROXY_URL.
 *  ⚠ DATENSCHUTZ: Wird TELEGRAM_BOT_TOKEN oder PROXY_URL gesetzt, MUSS vorher
 *  datenschutz.html Ziff. 5 (Übermittlungsweg) ergänzt werden – aktuell steht
 *  dort nur der mailto:-Weg.
 * ===================================================================== */
const CONFIG = {
  TELEGRAM_BOT_TOKEN: '',          // z. B. '1234567890:AAH...'
  CHAT_ID: '',                     // z. B. '123456789'
  PROXY_URL: '',                   // optional: eigener Endpoint, erhält JSON {name, company, contact, topic, callback, task, page}
  FALLBACK_EMAIL: 'info@ag-ki.de',
  HOURLY_RATE: 35,                 // € pro Stunde (Rechner)
  AUTOMATION_SHARE: 0.75,          // Anteil der Routine, der realistisch automatisierbar ist
  WORK_WEEKS: 46                   // Arbeitswochen pro Jahr (abzgl. Urlaub/Feiertage)
};

document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  /* ---------- Jahr im Footer ---------- */
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Navbar: Hintergrund beim Scrollen + Mobile-Menü ---------- */
  const nav = document.getElementById('navbar');
  const onScroll = () => nav && nav.classList.toggle('nav-scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const menuBtn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (menuBtn && menu) {
    const setOpen = open => {
      menu.classList.toggle('hidden', !open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    };
    menuBtn.addEventListener('click', () => setOpen(menu.classList.contains('hidden')));
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---------- Scroll-Reveal ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px 10% 0px' });   // kurz VOR dem Sichtbarwerden starten → kein „Nachziehen“ beim Scrollen
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- Ersparnis-Rechner ---------- */
  const range = document.getElementById('hours');
  if (range) {
    const fmtInt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
    const fmt1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
    const fmtEur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const out = {
      hours: document.getElementById('hours-value'),
      savedWeek: document.getElementById('saved-week'),
      savedYear: document.getElementById('saved-year'),
      eurYear: document.getElementById('eur-year'),
      days: document.getElementById('saved-days')
    };
    const animateTo = (el, target, fmt) => {
      const start = Number(el.dataset.value || 0);
      const t0 = performance.now(), dur = 450;
      el.dataset.value = target;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(start + (target - start) * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const update = () => {
      const h = Number(range.value);
      const pct = ((h - range.min) / (range.max - range.min)) * 100;
      range.style.setProperty('--p', pct + '%');
      range.setAttribute('aria-valuetext', h + ' Stunden pro Woche');
      out.hours.textContent = h;
      const week = h * CONFIG.AUTOMATION_SHARE;
      const year = week * CONFIG.WORK_WEEKS;
      animateTo(out.savedWeek, week, v => fmt1.format(v));
      animateTo(out.savedYear, year, v => fmtInt.format(v));
      animateTo(out.eurYear, year * CONFIG.HOURLY_RATE, v => fmtEur.format(v));
      animateTo(out.days, year / 8, v => fmtInt.format(v));
    };
    range.addEventListener('input', update);
    update();
  }

  /* ---------- Kontaktformular ---------- */
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const submitBtn = form.querySelector('button[type="submit"]');

  const showStatus = (type, html) => {
    status.className = 'mt-4 rounded-xl px-4 py-3 text-sm ' + (type === 'ok'
      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
      : type === 'warn'
        ? 'bg-amber-500/10 text-amber-200 border border-amber-500/30'
        : 'bg-red-500/10 text-red-300 border border-red-500/30');
    status.innerHTML = html;
    status.hidden = false;
  };

  const buildMailto = d => {
    const subject = `Anfrage Erstgespräch – ${d.company || d.name}`;
    const body = `Name: ${d.name}\nUnternehmen: ${d.company || '–'}\nKontakt: ${d.contact}\nAnliegen: ${d.topic || '–'}\nRückruf: ${d.callback || '–'}\n\nAufgabe:\n${d.task}`;
    return `mailto:${CONFIG.FALLBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const sendTelegram = async d => {
    const text =
      `🆕 <b>Neue Anfrage über die Website</b>\n\n` +
      `👤 <b>Name:</b> ${escapeHtml(d.name)}\n` +
      `🏢 <b>Unternehmen:</b> ${escapeHtml(d.company || '–')}\n` +
      `📬 <b>Kontakt:</b> ${escapeHtml(d.contact)}\n` +
      `🎯 <b>Anliegen:</b> ${escapeHtml(d.topic || '–')}\n` +
      `⏰ <b>Rückruf:</b> ${escapeHtml(d.callback || '–')}\n\n` +
      `📝 <b>Aufgabe:</b>\n${escapeHtml(d.task)}\n\n` +
      `🌐 ${escapeHtml(location.href)}`;
    // URLSearchParams = "simple request" → kein CORS-Preflight nötig
    const body = new URLSearchParams({ chat_id: CONFIG.CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: 'true' });
    const res = await fetch(`https://api.telegram.org/bot${CONFIG.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(json.description || 'Telegram-Fehler ' + res.status);
  };

  const sendProxy = async d => {
    const res = await fetch(CONFIG.PROXY_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...d, page: location.href })
    });
    if (!res.ok) throw new Error('Proxy-Fehler ' + res.status);
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.hidden = true;

    // Honeypot gegen Spam-Bots
    const f = n => form.elements.namedItem(n);
    if (f('website') && f('website').value) return;

    let valid = true;
    form.querySelectorAll('[required]').forEach(el => {
      const ok = el.type === 'checkbox' ? el.checked : el.value.trim().length > 0;
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok) valid = false;
    });
    if (!valid) {
      showStatus('error', 'Bitte füllen Sie alle Pflichtfelder aus und bestätigen Sie die Datenschutzerklärung.');
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const d = {
      name: f('name').value.trim(),
      company: f('company').value.trim(),
      contact: f('contact').value.trim(),
      topic: f('topic') ? f('topic').value : '',
      callback: f('callback') ? f('callback').value : '',
      task: f('task').value.trim()
    };

    const hasTelegram = CONFIG.TELEGRAM_BOT_TOKEN && CONFIG.CHAT_ID;
    if (!CONFIG.PROXY_URL && !hasTelegram) {
      window.location.href = buildMailto(d);
      showStatus('warn', 'Ihr E-Mail-Programm wurde geöffnet. Bitte senden Sie die vorbereitete Nachricht ab.');
      return;
    }

    const label = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Wird gesendet …';
    try {
      if (CONFIG.PROXY_URL) await sendProxy(d); else await sendTelegram(d);
      form.reset();
      showStatus('ok', '<strong>Vielen Dank!</strong> Ihre Anfrage ist eingegangen. Wir melden uns in der Regel innerhalb von 24 Stunden (werktags).');
    } catch (err) {
      console.error(err);
      showStatus('warn', `Die Übertragung hat leider nicht geklappt. <a class="underline font-semibold" href="${buildMailto(d)}">Anfrage stattdessen per E-Mail senden</a>.`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = label;
    }
  });

  form.querySelectorAll('[required]').forEach(el =>
    el.addEventListener('input', () => el.removeAttribute('aria-invalid')));
});

/* =====================================================================
 *  LIVE-DEMO im Hero (Smartphone-Chat mit 3 Szenarien)
 *  Szenarien sind reine Daten: Schritte mit Typ, Wartezeit und HTML.
 *  Typen: sys (Hinweiszeile), user (rechts, blau), bot (links, mit Tipp-Animation)
 * ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const chat = document.getElementById('chat');
  if (!chat) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const SCENARIOS = {
    buero: {
      title: 'Büro-Assistent',
      sub: 'online · Server in Deutschland',
      steps: [
        { type: 'sys', html: 'Heute, 09:14' },
        { type: 'user', wait: 500, time: '09:14', html:
          `<div class="file-pill"><span class="file-icon">PDF</span><span><b>Rechnung_Energie_12-2026.pdf</b><br><span class="opacity-75">184 KB</span></span></div>
           Bitte prüfen. Den Vertrag wollen wir kündigen.` },
        { type: 'bot', typing: 1300, time: '09:14', wide: true, html:
          `<span class="chip-ok">⚡ Erkannt in 2,8 s</span>
           <div class="data-card"><dl>
             <dt>Absender</dt><dd>Nordlicht Energie GmbH</dd>
             <dt>Betrag</dt><dd>214,60 €</dd>
             <dt>Kategorie</dt><dd>Strom / Gas (SKR03 4240)</dd>
             <dt>Fällig</dt><dd>28.12.2026</dd>
             <dt>Vertrag</dt><dd>NE-7781-22</dd>
           </dl></div>` },
        { type: 'bot', typing: 1100, time: '09:14', html:
          `🔁 <b>Erstattungs-Check:</b> Guthaben aus der Jahresabrechnung 2025 über <b>48,20 €</b> ist noch offen und wird verrechnet.<br>Zu zahlen: <b class="text-emerald-400">166,40 €</b>` },
        { type: 'bot', typing: 1500, time: '09:15', wide: true, html:
          `✍️ Kündigung nach <b>DIN 5008</b> vorbereitet – bitte prüfen:
           <div class="letter">
             <div class="letter-head"><span>Muster GmbH · Hafenstr. 1 · 28217 Bremen</span><span>${today}</span></div>
             <p><strong>Kündigung des Energieliefervertrags Nr. NE-7781-22</strong></p>
             <p class="mt-1">Sehr geehrte Damen und Herren,</p>
             <p class="mt-1">hiermit kündigen wir den o. g. Vertrag fristgerecht zum nächstmöglichen Zeitpunkt. Bitte verrechnen Sie das Guthaben von 48,20 € und bestätigen Sie uns die Kündigung schriftlich.</p>
             <p class="mt-1">Mit freundlichen Grüßen</p>
           </div>
           <div class="chat-actions">
             <button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="approve">✓ Freigeben &amp; senden</button>
             <button type="button" class="chat-btn chat-btn-ghost" data-action="edit">Bearbeiten</button>
           </div>` }
      ],
      actions: {
        approve: () => [
          { type: 'user', wait: 150, time: '09:15', html: '✓ Freigegeben' },
          { type: 'bot', typing: 1000, time: '09:15', html:
            `📤 Kündigung per E-Mail versendet und als PDF abgelegt unter <b>Verträge › Energie</b>.<br>💶 Überweisung über 166,40 € liegt zur Freigabe im Banking bereit.` },
          { type: 'sys', wait: 400, html: '✅ Erledigt in unter 1 Minute – statt ca. 20 Minuten Handarbeit' }
        ],
        edit: () => [
          { type: 'user', wait: 150, time: '09:15', html: 'Bitte Kündigung zum 31.03.2027.' },
          { type: 'bot', typing: 1000, time: '09:15', html:
            `Erledigt – Kündigungsdatum auf <b>31.03.2027</b> angepasst. Nichts geht raus ohne Ihre Freigabe.
             <div class="chat-actions"><button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="approve">✓ Freigeben &amp; senden</button></div>` }
        ]
      }
    },

    immo: {
      title: 'Vermietungs-Assistent',
      sub: 'antwortet 24/7 · Hausverwaltung Muster',
      steps: [
        { type: 'sys', html: 'Heute, 21:47 · Neue Anfrage über ImmoScout24' },
        { type: 'user', wait: 500, time: '21:47', wide: true, html:
          `<div class="-mx-1 -mt-1 mb-2 rounded-lg bg-white/15 px-2 py-1.5 text-[11px]">🏠 <b>3-Zi.-Wohnung · Bremen-Findorff</b><br>78 m² · 1.150 € warm · ab 01.02.2027</div>
           Guten Abend, wir (2 Erwachsene, 1 Kind) interessieren uns sehr für die Wohnung. Ist sie noch frei und wann könnten wir sie besichtigen?<br><span class="opacity-75">– Julia Meyer</span>` },
        { type: 'sys', wait: 900, html:
          '🔒 Intern: Objekt verfügbar ✓ · Haushaltsgröße passt ✓ · Anfrage priorisiert' },
        { type: 'bot', typing: 1600, time: '21:47', wide: true, html:
          `Guten Abend Frau Meyer,<br>vielen Dank für Ihr Interesse! Die 3-Zimmer-Wohnung in Findorff ist <b>ab dem 01.02.2027 verfügbar</b> und mit dem separaten Kinderzimmer ideal für Ihre Familie.<br><br>
           Damit wir die Besichtigung vorbereiten können, füllen Sie bitte kurz unsere Selbstauskunft aus:
           <div class="chat-actions"><button type="button" class="chat-btn chat-btn-ghost" data-action="form">📋 Selbstauskunft (2 Min.)</button></div>
           <div class="mt-3">Folgende Besichtigungstermine sind frei:</div>
           <div class="chat-actions">
             <button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="slot" data-slot="Di, 12.01. · 17:30">Di, 12.01. · 17:30</button>
             <button type="button" class="chat-btn chat-btn-primary" data-action="slot" data-slot="Do, 14.01. · 18:00">Do, 14.01. · 18:00</button>
             <button type="button" class="chat-btn chat-btn-primary" data-action="slot" data-slot="Sa, 16.01. · 11:00">Sa, 16.01. · 11:00</button>
           </div>` },
        { type: 'sys', wait: 300, html: '⚡ Antwort nach 9 Sekunden – um 21:47 Uhr' }
      ],
      actions: {
        slot: btn => [
          { type: 'user', wait: 150, time: '21:49', html: `${btn.dataset.slot} passt uns perfekt!` },
          { type: 'bot', typing: 1100, time: '21:49', html:
            `Wunderbar, Frau Meyer! Ihr Termin ist bestätigt: <b>${btn.dataset.slot} Uhr</b>. Eine Kalendereinladung mit Adresse ist unterwegs – wir erinnern Sie 24 Std. vorher.` },
          { type: 'sys', wait: 400, html: '🔒 Intern: Termin im Kalender eingetragen · Makler per Telegram informiert' }
        ],
        form: () => [
          { type: 'bot', typing: 800, time: '21:48', html: '📋 Die Selbstauskunft öffnet sich als kurzes, DSGVO-konformes Online-Formular. Die Daten landen direkt in Ihrem CRM.' }
        ]
      }
    },
    markt: {
      title: 'Markt-Scanner',
      sub: 'überwacht 24/7 · DE / NL · Muster Handel',
      steps: [
        { type: 'sys', html: 'Heute, 06:12 · Neues Inserat erkannt' },
        { type: 'bot', typing: 1100, time: '06:12', wide: true, html:
          `🔔 <b>Treffer auf Marktplaats (NL)</b> – passt zu Ihrem Suchprofil
           <div class="data-card"><dl>
             <dt>Artikel</dt><dd>E-Stapler 2,5 t · Bj. 2019</dd>
             <dt>Standort</dt><dd>Groningen (NL)</dd>
             <dt>Preis</dt><dd>8.900 €</dd>
             <dt>Ø Wert DE</dt><dd>12.400 €</dd>
             <dt>Transport</dt><dd>180 km · ca. 320 €</dd>
           </dl></div>
           Geschätzte Marge: <b class="text-emerald-400">≈ 3.180 €</b>` },
        { type: 'bot', typing: 1500, time: '06:12', wide: true, html:
          `✍️ Erste Nachricht an den Verkäufer – auf Niederländisch, bitte prüfen:
           <div class="letter">
             <p>Goedemorgen, is de heftruck nog beschikbaar? Wij kunnen deze week ophalen en direct betalen. Zou € 8.200 bespreekbaar zijn?</p>
             <p class="mt-1 opacity-70">DE: Guten Morgen, ist der Stapler noch verfügbar? Wir können diese Woche abholen und sofort zahlen. Wären 8.200 € verhandelbar?</p>
           </div>
           <div class="chat-actions">
             <button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="approve">✓ Freigeben &amp; senden</button>
             <button type="button" class="chat-btn chat-btn-ghost" data-action="price">Anderen Preis bieten</button>
           </div>` }
      ],
      actions: {
        approve: () => [
          { type: 'user', wait: 150, time: '06:14', html: '✓ Freigegeben' },
          { type: 'sys', wait: 500, html: '📤 Nachricht gesendet · 06:14 Uhr' },
          { type: 'bot', typing: 1800, time: '06:31', wide: true, html:
            `📩 <b>Antwort des Verkäufers</b> (NL → DE übersetzt):<br><i>„Guten Morgen! 8.400 € und er gehört Ihnen. Abholung am Donnerstag wäre ideal.“</i><br><br>
             Neue Marge: <b class="text-emerald-400">≈ 3.680 €</b>. Zusagen und Abholung planen?
             <div class="chat-actions">
               <button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="deal">✓ Zusagen &amp; Abholung planen</button>
             </div>` }
        ],
        price: () => [
          { type: 'user', wait: 150, time: '06:13', html: 'Bitte 8.000 € anbieten.' },
          { type: 'bot', typing: 1000, time: '06:13', html:
            `Angepasst auf <b>8.000 €</b> – Ton bleibt freundlich, Abholung und Sofortzahlung als Argument. Nichts geht raus ohne Ihre Freigabe.
             <div class="chat-actions"><button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="approve">✓ Freigeben &amp; senden</button></div>` }
        ],
        deal: () => [
          { type: 'user', wait: 150, time: '06:33', html: '✓ Zusagen' },
          { type: 'bot', typing: 1200, time: '06:33', html:
            `🤝 Zusage auf Niederländisch gesendet.<br>🚚 Route Bremen → Groningen: <b>ca. 2 Std. 15 Min.</b> · Abholung <b>Do, 10:00</b> im Kalender vorgemerkt.` },
          { type: 'sys', wait: 400, html: '✅ Vom Inserat bis zur Zusage in 21 Minuten – noch vor Arbeitsbeginn' }
        ]
      }
    }
  };

  const titleEl = document.getElementById('chat-title');
  const subEl = document.getElementById('chat-sub');
  const tabs = [...document.querySelectorAll('.demo-tab')];
  let current = 'buero';
  let runId = 0;
  let queue = Promise.resolve();

  const sleep = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  const scrollDown = () => chat.scrollTo({ top: chat.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });

  const render = step => {
    if (step.type === 'sys') {
      const el = document.createElement('div');
      el.className = 'msg-sys';
      el.innerHTML = step.html;
      return el;
    }
    const el = document.createElement('div');
    el.className = `msg msg-${step.type}` + (step.wide ? ' msg-wide' : '');
    el.innerHTML = `<div class="bubble">${step.html}</div>` + (step.time ? `<div class="msg-time">${step.time}${step.type === 'user' ? ' ✓✓' : ''}</div>` : '');
    return el;
  };

  const play = async (steps, id) => {
    for (const step of steps) {
      if (id !== runId) return;
      await sleep(step.wait ?? 350);
      if (id !== runId) return;
      if (step.type === 'bot' && step.typing && !reduceMotion) {
        const t = document.createElement('div');
        t.className = 'typing';
        t.setAttribute('aria-label', 'Assistent schreibt');
        t.innerHTML = '<span></span><span></span><span></span>';
        chat.appendChild(t); scrollDown();
        await sleep(step.typing);
        t.remove();
        if (id !== runId) return;
      }
      chat.appendChild(render(step));
      scrollDown();
    }
  };

  const start = name => {
    current = name;
    const id = ++runId;
    const sc = SCENARIOS[name];
    chat.innerHTML = '';
    titleEl.textContent = sc.title;
    subEl.textContent = sc.sub;
    tabs.forEach(t => {
      const on = t.dataset.scenario === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    queue = play(sc.steps, id);
  };

  // Interaktive Buttons im Chat (Freigabe, Termin wählen …)
  chat.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const fn = SCENARIOS[current].actions[btn.dataset.action];
    if (!fn) return;
    // Buttons der gleichen Nachricht sperren (Entscheidung ist getroffen)
    const scope = btn.dataset.action === 'form' ? [btn] : btn.closest('.bubble').querySelectorAll('[data-action]:not([data-action="form"])');
    scope.forEach(b => { b.disabled = true; b.classList.remove('chat-btn-pulse'); });
    if (btn.dataset.action === 'slot' || btn.dataset.action === 'approve') btn.textContent = '✓ ' + btn.textContent.replace(/^✓\s*/, '');
    const id = runId;
    queue = queue.then(() => play(fn(btn), id));
  });

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => start(tab.dataset.scenario));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); start(next.dataset.scenario);
    });
  });
  document.getElementById('demo-replay')?.addEventListener('click', () => start(current));

  // Links "In der Live-Demo ansehen" aus den Praxisbeispielen
  // → zur Demo scrollen, Telefon kurz hervorheben, Szenario starten.
  let io = null;
  const phone = document.querySelector('.phone');
  let spotlightTimer = 0;
  document.querySelectorAll('[data-demo]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (io) { io.disconnect(); io = null; }   // Auto-Start darf das gewählte Szenario nicht überschreiben
    const target = document.getElementById('demo') || chat;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    if (phone && !reduceMotion) {
      clearTimeout(spotlightTimer);   // Mehrfachklick: alte Zeitsteuerung darf neue Animation nicht abbrechen
      phone.classList.remove('is-spotlight'); void phone.offsetWidth; phone.classList.add('is-spotlight');
      spotlightTimer = setTimeout(() => phone.classList.remove('is-spotlight'), 2400);
    }
    start(a.dataset.demo);
    chat.focus({ preventScroll: true });
  }));

  // Start, sobald die Demo sichtbar ist
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) { io.disconnect(); io = null; start('buero'); }
    }, { threshold: 0.3 });
    io.observe(chat);
  } else start('buero');
});

/* =====================================================================
 *  Mobile Sticky-CTA: sichtbar nach dem Hero, verborgen am Kontaktformular
 * ===================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const cta = document.getElementById('sticky-cta');
  const hero = document.getElementById('top');
  const contact = document.getElementById('kontakt');
  if (!cta || !hero || !contact || !('IntersectionObserver' in window)) return;
  const links = cta.querySelectorAll('a');   // Erstgespräch + Anrufen
  const state = { hero: true, contact: false };
  const update = () => {
    const show = !state.hero && !state.contact;
    cta.classList.toggle('is-shown', show);
    cta.setAttribute('aria-hidden', String(!show));
    links.forEach(l => { l.tabIndex = show ? 0 : -1; });
  };
  new IntersectionObserver(([e]) => { state.hero = e.isIntersecting; update(); }, { threshold: 0.05 }).observe(hero);
  new IntersectionObserver(([e]) => { state.contact = e.isIntersecting; update(); }, { threshold: 0 }).observe(contact);
});
