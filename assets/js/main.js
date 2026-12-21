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
  PROXY_URL: 'https://ag-ki-leads.an24le17.workers.dev',   // optional: eigener Endpoint, erhält JSON {industry, size, tasks, hours, estimate, name, company, contact, callback, task, page}
  FALLBACK_EMAIL: 'info@ag-ki.de',
  WHATSAPP: '4917610312819',       // Fallback-Link bei Übertragungsfehler (wa.me, nur Ziffern)
  HOURLY_RATE: 35,                 // € pro Stunde (Rechner)
  AUTOMATION_SHARE: 0.75,          // Anteil der Routine, der realistisch automatisierbar ist
  WORK_WEEKS: 46                   // Arbeitswochen pro Jahr (abzgl. Urlaub/Feiertage)
};

document.documentElement.classList.add('js');

/* ---------- Seitenstart immer oben (iOS Safari / Telegram-Browser) ----------
 * Mobile Browser stellen sonst die alte Scrollposition wieder her (z. B. am Formular).
 * Nur ohne Anker (#kontakt etc.) und nur, solange der Nutzer selbst noch nicht scrollt.
 * Mit Anker: einmal hinspringen, danach Hash aus der Adresse entfernen → Neuladen startet oben. */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
(() => {
  const startHash = window.location.hash;   // einmal merken – der Hash wird unten entfernt
  let userScrolled = false;
  const mark = () => { userScrolled = true; };
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(t => window.addEventListener(t, mark, { once: true, passive: true }));
  const toTop = () => {
    if (startHash || userScrolled) return;
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, 0); }
  };
  toTop();
  document.addEventListener('DOMContentLoaded', toTop);
  // iOS/Telegram stellen die Position teils erst nach "load" wieder her → kurz nachfassen
  window.addEventListener('load', () => {
    toTop(); [50, 150, 400, 800].forEach(ms => setTimeout(toTop, ms));
    if (startHash) history.replaceState(history.state, '', location.pathname + location.search);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) toTop(); });
})();

/* ---------- Anker-Links (#kontakt, Menü …) scrollen, ohne den Hash in die Adresse zu schreiben ----------
 * Sonst landet z. B. …/#kontakt in Tab, Verlauf und Safari-Autovervollständigung → Seite öffnet später am Formular.
 * Externe Links mit Hash funktionieren weiterhin. Weich/hart über CSS scroll-behavior (inkl. reduced-motion). */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href^="#"]:not([href="#main"])');   // Skip-Link: Standard (Fokus für Tastatur)
  const id = a && a.getAttribute('href').slice(1);
  const target = id && document.getElementById(decodeURIComponent(id));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ block: 'start' });
});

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
    // Schutz: was beim Laden schon im Bild ist (Hero), sofort zeigen – nicht auf den ersten IO-Callback warten
    const vh = window.innerHeight || document.documentElement.clientHeight;
    reveals.forEach(el => {
      if (el.getBoundingClientRect().top < vh * 1.1) el.classList.add('is-visible');
      else io.observe(el);
    });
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

  /* ---------- Kontaktformular = Automatisierungs-Check in 3 Schritten ----------
   * Ohne JS: alle Schritte sichtbar, Absenden per mailto (action im <form>).
   * Mit JS: Schritt für Schritt, Validierung pro Schritt, Zustellung Proxy > Telegram > mailto. */
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const steps = [...form.querySelectorAll('.check-step')];
  const stepNum = document.getElementById('step-num');
  const stepBar = document.getElementById('step-bar');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const f = n => form.elements.namedItem(n);
  let step = 1;

  const showStatus = (type, html) => {
    status.className = 'mt-4 rounded-xl px-4 py-3 text-sm ' + (type === 'ok'
      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
      : type === 'warn'
        ? 'bg-amber-500/10 text-amber-200 border border-amber-500/30'
        : 'bg-red-500/10 text-red-300 border border-red-500/30');
    status.innerHTML = html;
    status.hidden = false;
  };

  // Stunden-Regler im Formular: übernimmt den Wert aus dem Rechner, solange er nicht selbst bewegt wurde
  const hours = f('hours'), hoursOut = document.getElementById('f-hours-out'), estH = document.getElementById('f-estimate-h');
  const fmtHours = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
  let hoursTouched = false;
  const paintHours = () => {
    if (!hours) return;
    const h = Number(hours.value);
    hours.style.setProperty('--p', ((h - hours.min) / (hours.max - hours.min)) * 100 + '%');
    hours.setAttribute('aria-valuetext', h + ' Stunden pro Woche');
    hoursOut.textContent = h;
    estH.textContent = fmtHours.format(h * CONFIG.AUTOMATION_SHARE * CONFIG.WORK_WEEKS) + ' Std.';
  };
  const syncFromCalculator = () => {
    if (hours && range && !hoursTouched) { hours.value = range.value; paintHours(); }
  };
  if (hours) {
    hours.addEventListener('input', () => { hoursTouched = true; paintHours(); });
    range?.addEventListener('input', syncFromCalculator);
    syncFromCalculator(); paintHours();
  }

  // Validierung pro Schritt – Radio/Checkbox-Gruppen werden als Gruppe geprüft
  const checkStep = n => {
    const el = steps[n - 1];
    if (n === 1 && !form.querySelector('input[name="industry"]:checked'))
      return { ok: false, focus: el.querySelector('input[name="industry"]'), msg: 'Bitte wählen Sie Ihre Branche.' };
    if (n === 2 && !form.querySelector('input[name="tasks[]"]:checked'))
      return { ok: false, focus: el.querySelector('input[name="tasks[]"]'), msg: 'Bitte wählen Sie mindestens eine Aufgabe.' };
    if (n === 3) {
      let first = null;
      el.querySelectorAll('input[required], textarea[required]').forEach(i => {
        const ok = i.type === 'checkbox' ? i.checked : i.value.trim().length > 0;
        i.setAttribute('aria-invalid', String(!ok));
        if (!ok && !first) first = i;
      });
      if (first) return { ok: false, focus: first, msg: 'Bitte füllen Sie alle Pflichtfelder aus und bestätigen Sie die Datenschutzerklärung.' };
    }
    return { ok: true };
  };

  const goTo = (n, { focus = true } = {}) => {
    step = Math.min(3, Math.max(1, n));
    form.dataset.step = String(step);
    steps.forEach((el, i) => el.classList.toggle('is-active', i === step - 1));
    stepNum.textContent = step;
    stepBar.style.width = (step / 3 * 100).toFixed(2) + '%';
    status.hidden = true;
    if (!focus) return;
    // Formularanfang sichtbar halten (v. a. auf dem Handy), dann Fokus auf die Schritt-Überschrift
    const top = form.getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight * 0.6)
      window.scrollTo({ top: window.scrollY + top - 96, behavior: reduceMotion ? 'auto' : 'smooth' });
    steps[step - 1].querySelector('legend')?.focus({ preventScroll: true });
  };

  const next = () => {
    const r = checkStep(step);
    if (!r.ok) { showStatus('error', r.msg); r.focus?.focus(); return; }
    goTo(step + 1);
  };
  form.querySelector('[data-next]')?.addEventListener('click', next);
  form.querySelector('[data-prev]')?.addEventListener('click', () => goTo(step - 1));
  form.addEventListener('change', e => {
    if (e.target.name === 'industry' || e.target.name === 'tasks[]') status.hidden = true;
  });

  const MAILTO_TASK_MAX = 1200;   // mailto-URLs werden je nach Client ab ~2000 Zeichen abgeschnitten
  const buildMailto = d => {
    const subject = `Automatisierungs-Check – ${d.company || d.name}`;
    const task = d.task.length > MAILTO_TASK_MAX ? d.task.slice(0, MAILTO_TASK_MAX) + ' … (gekürzt)' : d.task;
    const body =
      `Name: ${d.name}\nUnternehmen: ${d.company || '–'}\nKontakt: ${d.contact}\nRückruf: ${d.callback || '–'}\n\n` +
      `Branche: ${d.industry}\nMitarbeitende: ${d.size || '–'}\nZeitfresser: ${d.tasks}\n` +
      `Aufwand: ${d.hours} Std./Woche (Rechenbeispiel: ≈ ${d.estimate} Std./Jahr automatisierbar)\n\nDetails:\n${task || '–'}`;
    return `mailto:${CONFIG.FALLBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const sendTelegram = async d => {
    const text =
      `🆕 <b>Neuer Automatisierungs-Check</b>\n\n` +
      `👤 <b>Name:</b> ${escapeHtml(d.name)}\n` +
      `🏢 <b>Unternehmen:</b> ${escapeHtml(d.company || '–')}\n` +
      `📬 <b>Kontakt:</b> ${escapeHtml(d.contact)}\n` +
      `⏰ <b>Rückruf:</b> ${escapeHtml(d.callback || '–')}\n\n` +
      `🏷 <b>Branche:</b> ${escapeHtml(d.industry)}${d.size ? ` · ${escapeHtml(d.size)} Mitarbeitende` : ''}\n` +
      `⏳ <b>Zeitfresser:</b> ${escapeHtml(d.tasks)}\n` +
      `📊 <b>Aufwand:</b> ${escapeHtml(d.hours)} Std./Woche → ≈ ${escapeHtml(d.estimate)} Std./Jahr automatisierbar\n\n` +
      `📝 <b>Details:</b>\n${escapeHtml(d.task || '–').slice(0, 3000)}\n\n` +
      `🌐 ${escapeHtml(location.href)}`;
    // URLSearchParams = "simple request" → kein CORS-Preflight nötig
    const body = new URLSearchParams({ chat_id: CONFIG.CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: 'true' });
    const res = await fetch(`https://api.telegram.org/bot${CONFIG.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(json.description || 'Telegram-Fehler ' + res.status);
  };

  const sendProxy = async d => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);   // Spinner darf nicht ewig hängen
    try {
      const res = await fetch(CONFIG.PROXY_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...d, page: location.href }), signal: ctrl.signal
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error('Proxy-Fehler ' + res.status + (json.error ? ' ' + json.error : ''));
    } finally { clearTimeout(timer); }
  };

  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;                       // Doppelklick / doppeltes Enter
    if (step < 3) { next(); return; }          // Enter in Schritt 1–2 = „Weiter“
    status.hidden = true;
    if (f('website') && f('website').value) return;   // Honeypot gegen Spam-Bots

    for (const n of [1, 2, 3]) {               // alles prüfen, ggf. zum fehlerhaften Schritt springen
      const r = checkStep(n);
      if (!r.ok) { if (n !== step) goTo(n, { focus: false }); showStatus('error', r.msg); r.focus?.focus(); return; }
    }

    const h = Number(hours ? hours.value : 0);
    const d = {
      industry: form.querySelector('input[name="industry"]:checked')?.value || '',
      size: form.querySelector('input[name="size"]:checked')?.value || '',
      tasks: [...form.querySelectorAll('input[name="tasks[]"]:checked')].map(i => i.value).join(', '),
      hours: h,
      estimate: fmtHours.format(h * CONFIG.AUTOMATION_SHARE * CONFIG.WORK_WEEKS),
      name: f('name').value.trim(),
      company: f('company').value.trim(),
      contact: f('contact').value.trim(),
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
    sending = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Wird gesendet …';
    submitBtn.setAttribute('aria-busy', 'true');
    try {
      if (CONFIG.PROXY_URL) await sendProxy(d); else await sendTelegram(d);
      form.reset();
      hoursTouched = false; syncFromCalculator(); paintHours();
      goTo(1, { focus: false });
      showStatus('ok', '<strong>Vielen Dank! Ihre Anfrage wurde erfolgreich gesendet.</strong> Wir melden uns in der Regel innerhalb von 24 Stunden (werktags).');
    } catch (err) {
      console.error(err);
      showStatus('warn', `Die Übertragung hat leider nicht geklappt. Bitte erreichen Sie uns direkt: ` +
        `<a class="underline font-semibold" href="https://wa.me/${CONFIG.WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a> · ` +
        `<a class="underline font-semibold" href="${buildMailto(d)}">Anfrage per E-Mail senden</a> · ` +
        `<a class="underline font-semibold" href="tel:+${CONFIG.WHATSAPP}">Anrufen</a>`);
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = label;
      submitBtn.removeAttribute('aria-busy');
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
    kunde: {
      title: 'KI-Sekretär',
      sub: 'WhatsApp · antwortet 24/7',
      steps: [
        { type: 'sys', html: 'Heute, 21:30 · WhatsApp · Büro geschlossen' },
        { type: 'user', wait: 500, time: '21:30', html:
          'Guten Abend! Ich bin neu in Bremen und brauche Hilfe bei meiner Steuererklärung. Haben Sie nächste Woche einen Termin frei?' },
        { type: 'bot', typing: 1200, time: '21:30', wide: true, html:
          `Guten Abend und herzlich willkommen in Bremen! 👋 Gern helfen wir Ihnen. Diese Termine sind nächste Woche frei (45 Min., im Büro oder per Video):
           <div class="chat-actions">
             <button type="button" class="chat-btn chat-btn-primary chat-btn-pulse" data-action="slot" data-slot="Di, 10:00">Di, 10:00</button>
             <button type="button" class="chat-btn chat-btn-primary" data-action="slot" data-slot="Do, 16:30">Do, 16:30</button>
           </div>` },
        { type: 'sys', wait: 300, html: '⚡ Antwort nach 3 Sekunden – um 21:30 Uhr' }
      ],
      actions: {
        slot: btn => [
          { type: 'user', wait: 150, time: '21:31', html: `${btn.dataset.slot} passt perfekt. Daniel Weber.` },
          { type: 'bot', typing: 1100, time: '21:31', html:
            `Bestätigt, Herr Weber: <b>${btn.dataset.slot} Uhr</b>. 📎 Bringen Sie bitte Ihre Lohnsteuerbescheinigung mit – oder schicken Sie hier ein Foto, dann prüfe ich vorab, ob alles vollständig ist.` },
          { type: 'sys', wait: 600, html:
            `🔒 Intern: Termin im Kalender · an den Inhaber per Telegram:<br><b>Neue Anfrage</b> · Daniel Weber · Steuererklärung · ${btn.dataset.slot}` },
          { type: 'sys', wait: 1400, html: 'Neuer Chat · 21:42 · WhatsApp' },
          { type: 'user', wait: 400, time: '21:42', html:
            'Здравствуйте! Можно записаться на консультацию? Я пока плохо говорю по-немецки.' },
          { type: 'bot', typing: 1200, time: '21:42', html:
            'Здравствуйте! Конечно, консультацию можно провести на русском. Свободно: <b>ср, 14:00</b> или <b>пт, 09:30</b>. Какое время вам удобно?' },
          { type: 'sys', wait: 1200, html: 'Neuer Chat · 21:55 · Website-Chat' },
          { type: 'user', wait: 400, time: '21:55', html:
            'Hi! Do you also offer consultations in English? I work at a company in the Überseestadt.' },
          { type: 'bot', typing: 1100, time: '21:55', html:
            'Hi! Of course – we are happy to advise you in English. Free slots: <b>Mon, 11:00</b> or <b>Wed, 15:30</b>. Which one suits you?' },
          { type: 'sys', wait: 500, html:
            '🌐 Antwortet automatisch in der Sprache des Kunden – die Zusammenfassung erhalten Sie auf Deutsch' },
          { type: 'sys', wait: 1200, html: 'Neuer Chat · 22:10 · Telegram' },
          { type: 'user', wait: 400, time: '22:10', html:
            `<div class="file-pill"><span class="file-icon">PDF</span><span><b>Lohnsteuerbescheinigung_2025.pdf</b><br><span class="opacity-75">96 KB</span></span></div>
             Hier meine Unterlagen für den Termin am Freitag. – Anna Schulz` },
          { type: 'bot', typing: 1300, time: '22:10', wide: true, html:
            `<span class="chip-ok">⚡ Geprüft in 4,2 s</span>
             <div class="data-card"><dl>
               <dt>Dokument</dt><dd>Lohnsteuerbescheinigung 2025 ✓</dd>
               <dt>Steuer-ID</dt><dd>vorhanden ✓</dd>
               <dt>Arbeitgeber</dt><dd>lesbar ✓</dd>
               <dt>Es fehlt</dt><dd>Nachweis Umzugskosten</dd>
             </dl></div>
             Danke, Frau Schulz! Bitte bringen Sie am Freitag noch die Rechnung der Umzugsfirma mit – dann ist alles vollständig.` },
          { type: 'sys', wait: 400, html: '✅ Drei neue Kunden und Unterlagen geprüft – während das Büro geschlossen war' }
        ]
      }
    },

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
  let current = 'kunde';
  let runId = 0;
  let queue = Promise.resolve();

  const sleep = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  // scrollTop statt scrollTo({behavior}) – bewegt garantiert nur den Chat, nie die Seite (iOS); weich per CSS
  const scrollDown = () => { chat.scrollTop = chat.scrollHeight; };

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
      if (entries.some(en => en.isIntersecting)) { io.disconnect(); io = null; start('kunde'); }
    }, { threshold: 0.3 });
    io.observe(chat);
  } else start('kunde');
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
