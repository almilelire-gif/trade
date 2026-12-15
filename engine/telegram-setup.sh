#!/usr/bin/env bash
# Vincula (o cambia) el bot de Telegram del motor. Ejecutar en una sesión SSH propia:
#   sudo bash /opt/inversum/engine/telegram-setup.sh
set -euo pipefail
ENGINE=/opt/inversum/engine
ENV_FILE="$ENGINE/.env"
[ "$(id -u)" -eq 0 ] || { echo "Ejecuta con sudo."; exit 1; }
[ -f "$ENV_FILE" ] || { echo "Primero instala el motor (install.sh)."; exit 1; }

echo "Pega el token de tu bot (el de @BotFather). No se verá al escribir."
read -r -s -p "Token del bot: " TOKEN </dev/tty; echo
me=$(curl -fsS "https://api.telegram.org/bot${TOKEN}/getMe" || true)
printf '%s' "$me" | grep -q '"ok":true' || { echo "Telegram no reconoce ese token."; exit 1; }
bot=$(printf '%s' "$me" | sed -n 's/.*"username":"\([^"]*\)".*/\1/p')
echo "Bot reconocido: @$bot. Envíale /start en Telegram ahora. Esperando (máx. 2 minutos)…"
CHAT=""
for _ in $(seq 1 24); do
  upd=$(curl -fsS "https://api.telegram.org/bot${TOKEN}/getUpdates?timeout=5" || true)
  CHAT=$(printf '%s' "$upd" | grep -o '"chat":{"id":-\?[0-9]*' | tail -1 | grep -o '\-\?[0-9]*$' || true)
  [ -n "$CHAT" ] && break
  sleep 5
done
[ -n "$CHAT" ] || { echo "No llegó ningún mensaje. Vuelve a intentarlo."; exit 1; }

tmp=$(mktemp)
grep -v -E '^(TELEGRAM_BOT_TOKEN|TELEGRAM_CHAT_ID)=' "$ENV_FILE" > "$tmp" || true
printf 'TELEGRAM_BOT_TOKEN=%s\nTELEGRAM_CHAT_ID=%s\n' "$TOKEN" "$CHAT" >> "$tmp"
install -m 600 "$tmp" "$ENV_FILE"; rm -f "$tmp"
cd "$ENGINE" && docker compose up -d engine >/dev/null
echo "✓ Telegram vinculado. Deberías recibir «Motor de noticias de Inversum en marcha» en unos segundos."
