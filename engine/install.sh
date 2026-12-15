#!/usr/bin/env bash
# Instalador del motor de noticias de Inversum (Ubuntu 24.04, Oracle Cloud ARM).
#
#   curl -fsSL https://raw.githubusercontent.com/almilelire-gif/trade/main/engine/install.sh | sudo bash
#
# Modo sin preguntas (para automatizarlo, p. ej. desde un asistente):
#   ... | sudo env NONINTERACTIVE=1 HIDE_SECRETS=1 SEC_CONTACT=email@ejemplo.com bash
#   El bot de Telegram se vincula después con: sudo bash /opt/inversum/engine/telegram-setup.sh
#
# Se puede volver a ejecutar sin problema: conserva la configuración (.env) y los certificados.
set -euo pipefail

REPO_URL="https://github.com/almilelire-gif/trade.git"
BRANCH="${BRANCH:-main}"
DIR=/opt/inversum
ENGINE="$DIR/engine"

say()  { printf '\n\033[1;36m▸ %s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$*"; }
die()  { printf '\n\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
ask()  { local __v; read -r -p "  $1 " __v </dev/tty; printf '%s' "$__v"; }
ask_secret() { local __v; read -r -s -p "  $1 " __v </dev/tty; echo >&2; printf '%s' "$__v"; }

[ "$(id -u)" -eq 0 ] || die "Ejecuta el instalador con sudo."
NONINTERACTIVE="${NONINTERACTIVE:-0}"
HIDE_SECRETS="${HIDE_SECRETS:-0}"
if [ "$NONINTERACTIVE" != "1" ] && ! { : </dev/tty; } 2>/dev/null; then
  NONINTERACTIVE=1
  warn "Sin terminal interactiva: se instala sin preguntas (Telegram se vincula después con telegram-setup.sh)."
fi

say "1/7 · Paquetes del sistema"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq docker.io docker-compose-v2 git openssl curl ca-certificates >/dev/null
systemctl enable --now docker >/dev/null
ok "Docker $(docker --version | awk '{print $3}' | tr -d ,) listo"

# Máquinas pequeñas (p. ej. VM.Standard.E2.1.Micro, 1 GB): memoria de intercambio para que no se quede sin RAM.
MEM_MB=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
if [ "$MEM_MB" -lt 3000 ] && ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  ok "Memoria pequeña (${MEM_MB} MB): añadidos 2 GB de intercambio"
fi

say "2/7 · Cortafuegos de la máquina (puerto 443)"
if iptables -C INPUT -p tcp --dport 443 -m state --state NEW -j ACCEPT 2>/dev/null; then
  ok "El puerto 443 ya estaba abierto"
else
  pos=$(iptables -L INPUT --line-numbers -n | awk '/REJECT/ {print $1; exit}')
  if [ -n "${pos:-}" ]; then
    iptables -I INPUT "$pos" -p tcp --dport 443 -m state --state NEW -j ACCEPT
  else
    iptables -A INPUT -p tcp --dport 443 -m state --state NEW -j ACCEPT
  fi
  if command -v netfilter-persistent >/dev/null; then netfilter-persistent save >/dev/null 2>&1 || true; fi
  ok "Puerto 443 abierto (recuerda abrirlo también en la Security List de Oracle)"
fi

say "3/7 · Código"
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" fetch -q origin "$BRANCH"
  git -C "$DIR" checkout -q -B "$BRANCH" "origin/$BRANCH"
  git -C "$DIR" reset -q --hard "origin/$BRANCH"
else
  git clone -q --branch "$BRANCH" "$REPO_URL" "$DIR"
fi
echo "$BRANCH" > "$ENGINE/.branch"
ok "Rama $BRANCH · $(git -C "$DIR" log -1 --format='%h %s')"

say "4/7 · Configuración"
ENV_FILE="$ENGINE/.env"
if [ -f "$ENV_FILE" ]; then
  ok "Se conserva la configuración existente ($ENV_FILE)"
else
  POSTGRES_PASSWORD=$(openssl rand -hex 24)
  ENGINE_TOKEN=$(openssl rand -hex 32)

  SEC_CONTACT="${SEC_CONTACT:-}"
  if [ -z "$SEC_CONTACT" ] && [ "$NONINTERACTIVE" != "1" ]; then
    echo "  La SEC (regulador de EE. UU.) exige que quien lee sus registros se identifique con un email."
    echo "  Solo se envía a sec.gov, en la cabecera de cada consulta."
    SEC_CONTACT=$(ask "Email de contacto para la SEC:")
  fi
  [ -n "$SEC_CONTACT" ] || warn "Sin email: las fuentes de la SEC pueden rechazar las consultas (se puede añadir después en $ENV_FILE)."

  TELEGRAM_BOT_TOKEN=""
  TELEGRAM_CHAT_ID=""
  if [ "$NONINTERACTIVE" != "1" ]; then
  echo
  echo "  Pega el token de tu bot de Telegram (el que te dio @BotFather). No se verá al escribir."
  echo "  Déjalo vacío para instalar sin avisos por Telegram."
  TELEGRAM_BOT_TOKEN=$(ask_secret "Token del bot:")
  if [ -n "$TELEGRAM_BOT_TOKEN" ]; then
    me=$(curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe" || true)
    if ! printf '%s' "$me" | grep -q '"ok":true'; then
      warn "Telegram no reconoce ese token. Se instala sin avisos; puedes añadirlo después en $ENV_FILE."
      TELEGRAM_BOT_TOKEN=""
    else
      bot=$(printf '%s' "$me" | sed -n 's/.*"username":"\([^"]*\)".*/\1/p')
      ok "Bot reconocido: @$bot"
      echo "  Abre Telegram y envía /start a @$bot (aunque ya lo hayas hecho, envíalo otra vez)."
      echo "  Esperando tu mensaje (máx. 2 minutos)…"
      for _ in $(seq 1 24); do
        upd=$(curl -fsS "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?timeout=5" || true)
        TELEGRAM_CHAT_ID=$(printf '%s' "$upd" | grep -o '"chat":{"id":-\?[0-9]*' | tail -1 | grep -o '\-\?[0-9]*$' || true)
        [ -n "$TELEGRAM_CHAT_ID" ] && break
        sleep 5
      done
      if [ -n "$TELEGRAM_CHAT_ID" ]; then ok "Chat vinculado"; else warn "No llegó ningún mensaje. Se instala sin avisos; vincúlalo después con telegram-setup.sh."; TELEGRAM_BOT_TOKEN=""; fi
    fi
  fi
  fi

  umask 077
  cat > "$ENV_FILE" <<ENV
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
ENGINE_TOKEN=$ENGINE_TOKEN
SEC_CONTACT=$SEC_CONTACT
TELEGRAM_BOT_TOKEN=$TELEGRAM_BOT_TOKEN
TELEGRAM_CHAT_ID=$TELEGRAM_CHAT_ID
ENV
  umask 022
  ok "Configuración guardada en $ENV_FILE (solo legible por root)"
fi

say "5/7 · Certificado HTTPS"
PUBLIC_IP=$(curl -fsS --max-time 10 https://api.ipify.org || curl -fsS --max-time 10 https://ifconfig.me || true)
[ -n "$PUBLIC_IP" ] || die "No se pudo averiguar la IP pública de la máquina."
mkdir -p "$ENGINE/certs" "$ENGINE/backups"
CERT="$ENGINE/certs/engine.crt"
if [ -f "$CERT" ] && openssl x509 -in "$CERT" -noout -text | grep -q "IP Address:$PUBLIC_IP"; then
  ok "Certificado existente para $PUBLIC_IP"
else
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 3650 \
    -subj "/CN=inversum-engine" -addext "subjectAltName=IP:$PUBLIC_IP" \
    -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,digitalSignature,keyCertSign" \
    -keyout "$ENGINE/certs/engine.key" -out "$CERT" 2>/dev/null
  chmod 600 "$ENGINE/certs/engine.key"
  ok "Certificado propio creado para $PUBLIC_IP (válido 10 años; Vercel lo reconocerá con ENGINE_CA)"
fi

say "6/7 · Arrancando (la primera vez tarda unos minutos)"
cd "$ENGINE"
docker compose up -d --build --remove-orphans
for _ in $(seq 1 60); do
  if curl -fsSk --max-time 3 https://127.0.0.1/health >/dev/null 2>&1; then break; fi
  sleep 3
done
curl -fsSk --max-time 3 https://127.0.0.1/health >/dev/null 2>&1 || die "El motor no responde. Revisa: cd $ENGINE && docker compose logs --tail 50 engine"
ok "Motor en marcha"

say "7/7 · Actualizaciones automáticas"
cat > /etc/systemd/system/inversum-update.service <<UNIT
[Unit]
Description=Actualiza el motor de noticias de Inversum
After=network-online.target docker.service
[Service]
Type=oneshot
ExecStart=/bin/bash $ENGINE/update.sh
UNIT
cat > /etc/systemd/system/inversum-update.timer <<UNIT
[Unit]
Description=Comprueba cada 10 minutos si hay una versión nueva del motor
[Timer]
OnBootSec=5min
OnUnitActiveSec=10min
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now inversum-update.timer >/dev/null
ok "El servidor se actualizará solo cuando haya cambios en la rama $BRANCH"

# shellcheck disable=SC1090
. "$ENV_FILE"
VERCEL_FILE="$ENGINE/vercel-env.txt"
umask 077
{
  echo "ENGINE_URL=https://$PUBLIC_IP"
  echo "ENGINE_TOKEN=$ENGINE_TOKEN"
  echo "ENGINE_CA="
  cat "$CERT"
} > "$VERCEL_FILE"
umask 022

printf '\n\033[1;32m══════════ Instalación completada ══════════\033[0m\n\n'
if [ "$HIDE_SECRETS" = "1" ]; then
  echo "Las 3 variables para Vercel (ENGINE_URL, ENGINE_TOKEN, ENGINE_CA) están en $VERCEL_FILE."
  echo "Para verlas, en una sesión SSH propia: sudo cat $VERCEL_FILE"
  [ -n "${TELEGRAM_CHAT_ID:-}" ] || echo "Para vincular Telegram, en una sesión SSH propia: sudo bash $ENGINE/telegram-setup.sh"
  exit 0
fi
echo "Añade estas 3 variables en Vercel → tu proyecto → Settings → Environment Variables"
echo "(no las pegues en ningún chat; puedes volver a verlas con: sudo cat $VERCEL_FILE)"
echo
echo "  ENGINE_URL   = https://$PUBLIC_IP"
echo "  ENGINE_TOKEN = $ENGINE_TOKEN"
echo "  ENGINE_CA    = (todo el bloque de abajo, incluidas las líneas BEGIN y END)"
echo
cat "$CERT"
echo
echo "Comprobar las fuentes:  cd $ENGINE && sudo docker compose exec engine npm run check-sources"
echo "Ver el registro:        cd $ENGINE && sudo docker compose logs -f --tail 50 engine"
