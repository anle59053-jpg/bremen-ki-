#!/usr/bin/env bash
# Auto-Deploy: committet und pusht alle Änderungen nach main (GitHub Pages).
# Läuft als Claude-Code-Stop-Hook am Ende jeder Antwort. Siehe CLAUDE.md → Deployment.
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
msg() { jq -nc --arg m "$1" '{systemMessage: $m}'; }

[ -z "$(git status --porcelain)" ] && exit 0

git add -A
# Schutz vor Geheimnissen: Telegram-Bot-Token im Diff oder sensible Dateien
if git diff --cached -U0 | grep -E '^\+' | grep -qE '[0-9]{8,10}:[A-Za-z0-9_-]{35}' \
   || git diff --cached --name-only | grep -qE '(^|/)(\.env.*|.*\.pem|id_rsa.*|settings\.local\.json)$'; then
  git reset -q
  msg "Auto-Deploy gestoppt: mögliches Geheimnis (Token/.env/Key) in den Änderungen. Nichts committet."
  exit 0
fi

git commit -q -m "Update website" || { msg "Auto-Deploy: Commit fehlgeschlagen."; exit 0; }
if out=$(git push -q origin main 2>&1); then
  msg "Auto-Deploy: $(git log --oneline -1) → origin/main gepusht."
else
  msg "Auto-Deploy: Push fehlgeschlagen: ${out:0:300}"
fi
exit 0
