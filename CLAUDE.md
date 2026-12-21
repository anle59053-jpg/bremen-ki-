# CLAUDE.md – landing_bremen

Statischer B2B-Landing-Page / Portfolio für eine Agentur für KI-Automatisierung in Bremen.
Sprache der Website: **Deutsch** (Geschäftsdeutsch, Sie-Form). Die Doku für den Betreiber (README) ist auf Russisch.

## Stack
- Reines HTML5, kein Build-Schritt, kein Node/npm im Projekt.
- Tailwind CSS 3.4.17 (Play-CDN-Skript) als **lokale Kopie** `assets/js/vendor/tailwind-3.4.17.js` (Sicherheit + DSGVO: kein Fremd-CDN). Update: neue Datei herunterladen, testen, alle 3 HTML-Seiten umstellen. Theme in `assets/js/tailwind-config.js`
  (muss **nach** dem CDN-Script geladen werden).
- Schriften: Inter + Plus Jakarta Sans über **Bunny Fonts** (EU, DSGVO-freundlich). Kein Google Fonts verwenden.
- Vanilla JS (`assets/js/main.js`), kein Framework.
- Hosting: GitHub Pages (`.nojekyll` vorhanden, alle Pfade relativ).

## Struktur
```
index.html              Startseite, Reihenfolge der Sektionen:
                        Navbar → Hero mit Live-Demo (#top) → Situationen (#situation, Einstieg nach Problem) → Vorher/Nachher (#vergleich) → Lösungen (#loesungen)
                        → Ersparnis-Rechner (#rechner) → Praxisbeispiele (#cases) → Vorteile (#vorteile)
                        → Ablauf (#ablauf) → FAQ (#faq) → Kontakt (#kontakt) → Mobile Sticky-CTA → Footer
impressum.html          Impressum nach § 5 DDG (Anton Gering, AG KI – Digitalisierung & Automation, Kleinunternehmer § 19 UStG)
datenschutz.html        Datenschutzerklärung nach DSGVO (Hosting GitHub, Bunny Fonts, Tailwind lokal, Formular per mailto)
assets/css/styles.css   Ergänzende Styles: .glass, .reveal, .range, .field, .legal, Navbar-Scrollzustand;
                        ab Block "v2": .phone/.chat/.msg-* (Demo), .vs-* (Vergleich), .case-* (Praxisbeispiele), .faq, .sticky-cta
assets/js/tailwind-config.js  Farben (ink-950 #0B1120, ink-900 #0F172A, emerald-500 #10B981, electric-500 #3B82F6), Fonts
assets/js/vendor/       tailwind-3.4.17.js (lokale Kopie des Play-CDN-Skripts)
assets/js/main.js       CONFIG oben (Telegram-Token, Chat-ID, Proxy, Fallback-Mail, Rechner-Parameter);
                        Navbar/Mobile-Menü, IntersectionObserver-Reveal, Rechner, Formular-Handler;
                        danach Live-Demo (SCENARIOS-Objekt) und Mobile Sticky-CTA
assets/img/favicon.svg  Logo-Platzhalter / Favicon
README.md               Anleitung (RU) für GitHub Pages
.htmlvalidate.json      html-validate-Konfig: recommended, aber long-title + no-inline-style aus
                        (Marken-Titel > 70 Zeichen, style="--d:…" für Reveal-Verzögerung sind gewollt)
```

## Sicherheit
- Jede Seite hat eine CSP per `<meta http-equiv="Content-Security-Policy">` (erlaubt: eigene Dateien, Bunny Fonts, `api.telegram.org`).
  Neue externe Quelle (Skript, Bild, PROXY_URL, Kalender-Widget) → in der CSP **aller 3 Seiten** ergänzen, sonst blockiert der Browser sie.
- Inline-Skript im `<head>` aller 3 Seiten (identisch: `classList.add('js')` + Scroll-Reset nach oben ohne Hash,
  `history.scrollRestoration='manual'` – Fix für iPhone/Telegram-Autoscroll) ist per sha256-Hash erlaubt. Bei Änderung des Inline-Skripts den Hash neu berechnen,
  keine weiteren Inline-Skripte oder `on*=`-Attribute einbauen.
- `frame-ancestors`/Security-Header sind über GitHub Pages nicht setzbar (nur mit eigenem Hosting/Cloudflare).

## Konventionen
- Scroll-Animation: Element bekommt Klasse `reveal`, optional Verzögerung per `style="--d:120ms"`.
  Ausblenden greift nur bei `html.js` (wird im `<head>` gesetzt) → ohne JS bleibt alles sichtbar.
  `prefers-reduced-motion` wird respektiert.
- Glass-Cards: `glass` (+ `glass-hover` für Hover-Lift). Bewusst **ohne** `backdrop-filter` (Scroll-Performance); `.glow` nutzt Maske statt `filter: blur`.
- Deko-`.glow` außerhalb des Hero immer in `<div class="glow-wrap" aria-hidden="true">…</div>` legen, sonst entsteht auf Mobilgeräten (iOS) horizontaler Leerraum. Grid-Kinder haben global `min-width: 0`.
- Marke: **AG KI** (Logo = Monogramm-Badge `AG` mit Emerald→Electric-Verlauf + Text `AG KI • Bremen`).
  Seitentitel/OG: `AG KI Bremen – KI-Automatisierung & Digitale Assistenten für Unternehmen`.
- Kontaktdaten (überall identisch halten: Impressum, Datenschutz Ziff. 1, `#kontakt`, Footer, JSON-LD, `FALLBACK_EMAIL`):
  Anton Gering · AG KI – Digitalisierung & Automation · Kurfürstenallee 50a, 28211 Bremen (Schwachhausen) ·
  Tel. `+49 176 10312819` (`tel:+4917610312819`) · E-Mail `info@ag-ki.de` (einzige Mailadresse der Website).
- Rechner: Formel `Stunden/Woche × AUTOMATION_SHARE (0,75) × WORK_WEEKS (46)`, Euro = × `HOURLY_RATE` (35 €).
  Bei Änderung der Parameter den Annahmen-Text in `#rechner` in `index.html` mit anpassen.
- Formular = „Automatisierungs-Check“ in 3 Schritten (`.check-step[data-step]`, Zustand in `form[data-step]`):
  1 industry (Pflicht, Radio) + size (optional) · 2 tasks[] (mind. 1 Checkbox) + hours (Regler, übernimmt Wert aus `#rechner`,
  solange nicht selbst bewegt) · 3 name*, company, contact*, callback, task (optional), consent*.
  Ohne JS: alle Schritte sichtbar, Absenden per `action="mailto:"`. Neue Felder immer auch in Telegram-Text, mailto
  (Details auf 1200 Zeichen gekürzt), Datenschutz Ziff. 5 ergänzen.
- Formular: `PROXY_URL` hat Vorrang vor Telegram; ohne Konfiguration → `mailto:`-Fallback.
  Telegram-Aufruf nutzt `URLSearchParams` (kein CORS-Preflight). Nutzereingaben werden HTML-escaped.
  Aktiv: `PROXY_URL` = Cloudflare Worker `ag-ki-leads` (https://ag-ki-leads.an24le17.workers.dev, Code in `cloudflare-worker/worker.js`,
  Token/Chat-ID nur als Worker-Secrets, Origin-Check + Rate-Limit). Datenschutz Ziff. 5 beschreibt Cloudflare + Telegram (VAE, Art. 49).
  Worker-Änderung: `npx wrangler@4 deploy worker.js --name ag-ki-leads` (CLOUDFLARE_API_TOKEN nötig). Bei Fehler: WhatsApp/mailto/Tel-Fallback.
- Keine sichtbaren Hinweise „für den Betreiber“ oder Muster-Vermerke in Impressum/Datenschutz – Notizen nur als HTML-Kommentar.

## Live-Demo im Hero (Smartphone-Chat)
- Szenarien sind Daten im Objekt `SCENARIOS` in `main.js` (`kunde` = Start/„KI-Sekretär“, `buero`, `immo`, `markt`). Jeder Schritt:
  `{ type: 'sys' | 'user' | 'bot', wait, typing, time, wide, html }`. `bot` mit `typing` zeigt vorher die Tipp-Animation.
- Klickbare Buttons im Chat: `data-action="<name>"` → Folge-Schritte aus `SCENARIOS[x].actions[name](button)`.
  Nach dem Klick werden die Entscheidungs-Buttons derselben Nachricht gesperrt (Ausnahme `form`).
- Tabs: `.demo-tab[data-scenario]` (role=tab, Pfeiltasten). Links mit `data-demo="buero"` starten ein Szenario.
- Start erst, wenn der Chat sichtbar ist; bei `prefers-reduced-motion` ohne Verzögerung.
- Alle Daten in der Demo sind fiktive Beispiele (Nordlicht Energie GmbH, Muster GmbH, „Julia Meyer“, „Daniel Weber“, „Anna Schulz“, Muster Handel). Keine echten Kundendaten verwenden.
- Rechtlicher Ton: Human-in-the-Loop sichtbar halten (Freigabe-Button vor kritischen Aktionen).

## Inhaltliche Regeln
- Seriöser B2B-Stil: keine Countdown-Timer, keine künstliche Verknappung, keine Fake-Bewertungen.
- Case-Kennzahlen nur aus echten Projekten. Abgeleitete Werte immer als „Rechenbeispiel“ kennzeichnen.
- FAQ: natives `<details>`; Fragen zusätzlich als FAQPage-JSON-LD im `<head>`. Bei Änderungen beides pflegen.

## Prüfen
```bash
npx -y html-validate@9 *.html      # HTML-Validierung (aktuell 0 Fehler)
node --check assets/js/main.js
python3 -m http.server 8000        # lokal ansehen: http://localhost:8000
```

## Deployment (STRIKTE REGEL)
Nach **jeder** Änderung an Design, Texten oder Code in diesem Repository ist ohne Rückfrage sofort
zu veröffentlichen, damit die Live-Site auf GitHub Pages aktualisiert wird:
```bash
git add . && git commit -m "Update website" && git push origin main
```
- Vorher die Prüfungen aus „Prüfen“ ausführen (keine neuen Validator-Fehler, `node --check` ok).
- Automatisiert per Stop-Hook (`.claude/settings.json` → `.claude/hooks/autopush.sh`): läuft am Ende jeder
  Claude-Antwort, committet/pusht nur bei Änderungen, bricht bei Telegram-Token, `.env`, Keys ab.
  Abschalten: `/hooks` oder den Eintrag in `.claude/settings.json` entfernen.
- Keine Geheimnisse committen (z. B. echter Telegram-Token in `CONFIG`, `.env`) – in dem Fall stoppen und nachfragen.
