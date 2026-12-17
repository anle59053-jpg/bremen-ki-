# Лендинг AG KI • Bremen

Статический сайт (HTML + Tailwind, локальная копия в `assets/js/vendor/` + JS). Сборка не нужна, работает на GitHub Pages бесплатно.

## 1. Перед публикацией заполните

| Что | Где |
|---|---|
| Название бренда | Уже задано: **AG KI** (логотип-монограмма `AG` в шапке/футере, `<title>` и мета-теги). Для смены — поиск и замена `AG KI` по `.html` |
| Ваши данные | `impressum.html` и `datenschutz.html` — всё в квадратных скобках `[…]` |
| E-Mail для запасного варианта | `assets/js/main.js` → `FALLBACK_EMAIL` |
| Telegram | `assets/js/main.js` → `TELEGRAM_BOT_TOKEN` и `CHAT_ID` (см. ниже) |

### Как подключить Telegram (через Cloudflare Worker — токен не попадает на сайт)
1. В Telegram откройте **@BotFather** → `/newbot` → получите токен. Напишите своему боту любое сообщение (иначе он не сможет вам писать).
2. Свой `chat_id` узнайте у **@userinfobot**.
3. Зайдите на [dash.cloudflare.com](https://dash.cloudflare.com) (бесплатный аккаунт) → **Workers & Pages** → **Create** → **Create Worker** → **Deploy**.
4. **Edit code** → замените весь код содержимым файла `cloudflare-worker/worker.js` → **Deploy**.
5. **Settings → Variables and Secrets → Add**:
   - `TELEGRAM_BOT_TOKEN` (тип **Secret**) — токен бота;
   - `TELEGRAM_CHAT_ID` (тип **Secret**) — ваш ID;
   - `ALLOWED_ORIGINS` (необязательно) — если появится свой домен, например `https://anle59053-jpg.github.io,https://ag-ki.de`.
6. Адрес Worker'а (`https://….workers.dev`) впишите в `PROXY_URL` в `assets/js/main.js` и в CSP (`connect-src`) всех трёх HTML-страниц.

Защита в Worker'е: принимает запросы только с адреса сайта, не больше 5 заявок за 10 минут с одного IP, отсекает honeypot, обрезает слишком длинные поля.
Токен **никогда** не вписывайте в `main.js`: сайт публичный, токен увидит любой.

> Если прокси не настроен или недоступен, форма предложит WhatsApp, E-Mail (`mailto:`) и звонок.

## 2. Публикация на GitHub Pages

1. Создайте аккаунт на <https://github.com> и новый **публичный** репозиторий, например `landing-bremen`.
2. Загрузите файлы одним из способов:
   - **Через браузер:** в репозитории нажмите *Add file → Upload files*, перетащите **всё содержимое** папки (включая папку `assets` и файл `.nojekyll`) и нажмите *Commit changes*.
   - **Через терминал:**
     ```bash
     cd ~/landing_bremen
     git init && git add . && git commit -m "Initial site"
     git branch -M main
     git remote add origin https://github.com/ВАШ_ЛОГИН/landing-bremen.git
     git push -u origin main
     ```
3. В репозитории откройте **Settings → Pages**.
4. В *Build and deployment* выберите **Source: Deploy from a branch**, ветку **main**, папку **/ (root)** и нажмите **Save**.
5. Через 1–2 минуты сайт откроется по адресу `https://ВАШ_ЛОГИН.github.io/landing-bremen/`.

### Свой домен (по желанию)
В *Settings → Pages → Custom domain* впишите домен, например `www.ihre-firma.de`. У регистратора домена добавьте CNAME-запись на `ВАШ_ЛОГИН.github.io`. После проверки включите **Enforce HTTPS**.

## 3. Как посмотреть локально
```bash
cd ~/landing_bremen && python3 -m http.server 8000
# открыть http://localhost:8000
```

## Юридические замечания (Германия)
- Impressum и Datenschutzerklärung — это **шаблоны**, а не юридическая консультация. Заполните все `[…]` и при возможности покажите тексты юристу.
- Шрифты подключены через Bunny Fonts (ЕС), а не через Google Fonts: в Германии за Google Fonts выписывали штрафы и предупреждения (Abmahnungen).
- Tailwind грузится с самого сайта, без внешнего CDN. Telegram (если настроить) передаёт данные за пределы ЕС. Это описано в `datenschutz.html`. Если поменяете способ доставки заявок, поправьте раздел 5 этого файла.
