#!/usr/bin/env bash
# Crea el servidor del motor de noticias en Oracle Cloud y lo deja instalado.
# Se ejecuta en la Cloud Shell de Oracle (icono >_ arriba a la derecha de la consola):
#
#   curl -fsSL https://raw.githubusercontent.com/almilelire-gif/trade/claude/relaxed-feynman-1z95fj/engine/oci-create.sh | bash
#
# Qué hace (todo dentro del plan gratuito "Always Free"):
#   1. Crea una red propia (inversum-vcn) con salida a internet y solo los puertos 22 y 443 abiertos.
#   2. Crea una clave SSH en la Cloud Shell (~/.ssh/inversum_rsa).
#   3. Intenta crear la máquina ARM gratuita (VM.Standard.A1.Flex) en todas las zonas,
#      primero con 2 OCPU/12 GB y luego con 1 OCPU/6 GB, reintentando varias rondas.
#   4. Si no hay hueco ARM, crea la máquina AMD gratuita (VM.Standard.E2.1.Micro).
#   5. Instala el motor por SSH (sin preguntas) y comprueba que responde.
# Se puede volver a ejecutar: reutiliza la red, la clave y la máquina si ya existen.
set -uo pipefail

NAME=inversum-engine
BRANCH="${BRANCH:-claude/relaxed-feynman-1z95fj}"
ROUNDS="${ROUNDS:-8}"          # rondas de intentos ARM antes de pasar a la máquina AMD
ARM_ONLY="${ARM_ONLY:-0}"      # 1 = no usar la máquina AMD, seguir intentando ARM
PERSIST="${PERSIST:-0}"        # 1 = reintentar sin parar (ARM y AMD alternando) hasta MAX_HOURS
MAX_HOURS="${MAX_HOURS:-8}"
KEY="$HOME/.ssh/inversum_rsa"

say()  { printf '\n\033[1;36m▸ %s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$*"; }
die()  { printf '\n\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
q()    { oci "$@" 2>/dev/null; }   # consulta silenciosa

command -v oci >/dev/null || die "Este script se ejecuta en la Cloud Shell de Oracle (icono >_ en la consola)."
command -v jq >/dev/null || die "Falta jq (en la Cloud Shell viene instalado)."

say "0 · Datos"
C="${OCI_TENANCY:-}"
if [ -z "$C" ]; then
  read -r -p "  Pega el OCID de tu tenancy (Perfil → Tenancy → OCID): " C </dev/tty
fi
[ -n "$C" ] || die "Sin OCID de tenancy no se puede continuar."
REGION="${OCI_REGION:-$(q iam region-subscription list --query 'data[?"is-home-region"]|[0]."region-name"' --raw-output)}"
ok "Región: ${REGION:-la de la Cloud Shell}"
read -r -p "  Email de contacto para la SEC (solo se envía a sec.gov): " SEC_CONTACT </dev/tty

say "1 · Red (inversum-vcn)"
VCN=$(q network vcn list --compartment-id "$C" --display-name inversum-vcn --lifecycle-state AVAILABLE --query 'data[0].id' --raw-output)
if [ -z "$VCN" ]; then
  VCN=$(oci network vcn create --compartment-id "$C" --cidr-blocks '["10.0.0.0/16"]' --display-name inversum-vcn \
        --wait-for-state AVAILABLE --query 'data.id' --raw-output) || die "No se pudo crear la red."
  ok "Red creada"
else
  ok "Red existente reutilizada"
fi
IGW=$(q network internet-gateway list --compartment-id "$C" --vcn-id "$VCN" --query 'data[0].id' --raw-output)
if [ -z "$IGW" ]; then
  IGW=$(oci network internet-gateway create --compartment-id "$C" --vcn-id "$VCN" --is-enabled true --display-name inversum-igw \
        --wait-for-state AVAILABLE --query 'data.id' --raw-output) || die "No se pudo crear la puerta de enlace a internet."
fi
VCN_JSON=$(oci network vcn get --vcn-id "$VCN")
RT=$(printf '%s' "$VCN_JSON" | jq -r '.data."default-route-table-id"')
SL=$(printf '%s' "$VCN_JSON" | jq -r '.data."default-security-list-id"')
oci network route-table update --rt-id "$RT" --force \
  --route-rules "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$IGW\"}]" >/dev/null \
  || die "No se pudo configurar la ruta a internet."
oci network security-list update --security-list-id "$SL" --force \
  --ingress-security-rules '[
    {"source":"0.0.0.0/0","protocol":"6","isStateless":false,"tcpOptions":{"destinationPortRange":{"min":22,"max":22}}},
    {"source":"0.0.0.0/0","protocol":"6","isStateless":false,"tcpOptions":{"destinationPortRange":{"min":443,"max":443}}},
    {"source":"0.0.0.0/0","protocol":"1","isStateless":false,"icmpOptions":{"type":3,"code":4}}
  ]' \
  --egress-security-rules '[{"destination":"0.0.0.0/0","protocol":"all","isStateless":false}]' >/dev/null \
  || die "No se pudieron configurar los puertos."
ok "Salida a internet y puertos 22 y 443 abiertos"
SUB=$(q network subnet list --compartment-id "$C" --vcn-id "$VCN" --display-name inversum-subnet --query 'data[0].id' --raw-output)
if [ -z "$SUB" ]; then
  SUB=$(oci network subnet create --compartment-id "$C" --vcn-id "$VCN" --cidr-block 10.0.0.0/24 --display-name inversum-subnet \
        --route-table-id "$RT" --security-list-ids "[\"$SL\"]" --prohibit-public-ip-on-vnic false \
        --wait-for-state AVAILABLE --query 'data.id' --raw-output) || die "No se pudo crear la subred."
fi
ok "Subred pública lista"

say "2 · Clave SSH"
mkdir -p "$HOME/.ssh" && chmod 700 "$HOME/.ssh"
if [ ! -f "$KEY" ]; then
  ssh-keygen -t rsa -b 4096 -N "" -C inversum -f "$KEY" >/dev/null
  ok "Clave creada en $KEY (guárdala: es la llave del servidor)"
else
  ok "Clave existente: $KEY"
fi

say "3 · Máquina"
ID=$(q compute instance list --compartment-id "$C" --display-name "$NAME" --lifecycle-state RUNNING --query 'data[0].id' --raw-output)
SHAPE_USED=""
if [ -n "$ID" ]; then
  ok "Ya existe una máquina $NAME en marcha: se reutiliza"
else
  ADS=$(oci iam availability-domain list --compartment-id "$C" | jq -r '.data[].name')
  [ -n "$ADS" ] || die "No se pudieron leer las zonas de disponibilidad."
  image_for() {
    oci compute image list --compartment-id "$C" --operating-system "Canonical Ubuntu" --operating-system-version "24.04" \
      --shape "$1" --sort-by TIMECREATED --sort-order DESC --all 2>/dev/null \
      | jq -r '[.data[] | select(."display-name" | test("Minimal") | not)][0].id // empty'
  }
  launch() { # $1=AD $2=shape $3=shape-config(opcional) $4=imagen $5=disco
    local args=(compute instance launch --no-retry --compartment-id "$C" --availability-domain "$1" --shape "$2" --image-id "$4"
      --subnet-id "$SUB" --assign-public-ip true --display-name "$NAME" --ssh-authorized-keys-file "$KEY.pub"
      --wait-for-state RUNNING --max-wait-seconds 900 --query 'data.id' --raw-output)
    [ -n "$3" ] && args+=(--shape-config "$3")
    [ -n "$5" ] && args+=(--boot-volume-size-in-gbs "$5")
    oci "${args[@]}" 2>/tmp/inversum-launch.err
  }
  # Un intento, con pausa para no superar el límite de peticiones de Oracle (TooManyRequests).
  # Devuelve: 0 creada · 1 sin hueco · 2 límite de peticiones · 3 otro error
  attempt() {
    ID=$(launch "$@")
    if [ -n "$ID" ]; then echo "creada"; return 0; fi
    if grep -qi "TooManyRequests\|\"status\": 429" /tmp/inversum-launch.err; then echo "Oracle pide esperar"; sleep 90; return 2; fi
    if grep -qi "capacity" /tmp/inversum-launch.err; then echo "sin hueco"; sleep 30; return 1; fi
    echo "error"; grep -E '"(code|message)"' /tmp/inversum-launch.err | sed 's/^ */    /'; sleep 30; return 3
  }
  ARM_IMG=$(image_for VM.Standard.A1.Flex)
  [ -n "$ARM_IMG" ] || warn "No se encontró la imagen Ubuntu 24.04 para ARM."
  if [ "$PERSIST" = "1" ]; then
    MICRO_IMG=$(image_for VM.Standard.E2.1.Micro)
    DEADLINE=$(( $(date +%s) + MAX_HOURS * 3600 ))
    n=1
    echo "  Modo persistente: se reintenta cada ~2-3 minutos durante un máximo de $MAX_HOURS h. Deja la pestaña abierta."
    while [ -z "$ID" ] && [ "$(date +%s)" -lt "$DEADLINE" ]; do
      for AD in $ADS; do
        printf '  [%s] Intento %s · ARM 1 OCPU / 6 GB … ' "$(date +%H:%M)" "$n"
        if [ -n "$ARM_IMG" ] && attempt "$AD" VM.Standard.A1.Flex '{"ocpus":1,"memoryInGBs":6}' "$ARM_IMG" 100; then SHAPE_USED="ARM 1 OCPU / 6 GB"; break 2; fi
        sleep 60
        if [ "$ARM_ONLY" != "1" ] && [ -n "$MICRO_IMG" ]; then
          printf '  [%s] Intento %s · AMD E2.1.Micro … ' "$(date +%H:%M)" "$n"
          if attempt "$AD" VM.Standard.E2.1.Micro "" "$MICRO_IMG" ""; then SHAPE_USED="AMD E2.1.Micro"; break 2; fi
          sleep 60
        fi
      done
      n=$((n + 1))
    done
  fi
  round=1
  while [ -z "$ID" ] && [ -n "$ARM_IMG" ] && [ "$PERSIST" != "1" ]; do
    for cfg in '{"ocpus":2,"memoryInGBs":12}' '{"ocpus":1,"memoryInGBs":6}'; do
      for AD in $ADS; do
        printf '  Ronda %s/%s · ARM %s · %s … ' "$round" "$ROUNDS" "$(echo "$cfg" | jq -r '"\(.ocpus) OCPU / \(.memoryInGBs) GB"')" "${AD##*:}"
        if attempt "$AD" VM.Standard.A1.Flex "$cfg" "$ARM_IMG" 100; then SHAPE_USED="ARM $cfg"; break 3; fi
      done
    done
    if [ "$ARM_ONLY" != "1" ] && [ "$round" -ge "$ROUNDS" ]; then break; fi
    round=$((round + 1))
  done
  if [ -z "$ID" ] && [ "$PERSIST" != "1" ]; then
    warn "Sin hueco en ARM. Se crea la máquina AMD gratuita (1 GB de memoria; suficiente para empezar)."
    MICRO_IMG=$(image_for VM.Standard.E2.1.Micro)
    [ -n "$MICRO_IMG" ] || die "No se encontró la imagen Ubuntu 24.04 para la máquina AMD."
    for n in 1 2 3 4 5 6; do
      for AD in $ADS; do
        printf '  Intento %s · AMD E2.1.Micro · %s … ' "$n" "${AD##*:}"
        if attempt "$AD" VM.Standard.E2.1.Micro "" "$MICRO_IMG" ""; then SHAPE_USED="AMD E2.1.Micro"; break 2; fi
      done
    done
  fi
  [ -n "$ID" ] || die "No se pudo crear ninguna máquina ahora mismo. Vuelve a ejecutar el script más tarde."
  ok "Máquina creada (${SHAPE_USED})"
fi
IP=$(oci compute instance list-vnics --instance-id "$ID" --query 'data[0]."public-ip"' --raw-output)
[ -n "$IP" ] || die "La máquina no tiene IP pública."
ok "IP pública: $IP"

say "4 · Esperando a que arranque (1–3 minutos)"
SSH=(ssh -i "$KEY" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=8 -o ServerAliveInterval=30 "ubuntu@$IP")
for _ in $(seq 1 40); do
  "${SSH[@]}" true 2>/dev/null && break
  sleep 6
done
"${SSH[@]}" true 2>/dev/null || die "No se puede entrar por SSH en $IP. Vuelve a ejecutar el script en unos minutos."
ok "Conectado por SSH"

say "5 · Instalando el motor (5–10 minutos)"
"${SSH[@]}" "curl -fsSL https://raw.githubusercontent.com/almilelire-gif/trade/$BRANCH/engine/install.sh | sudo env BRANCH=$BRANCH NONINTERACTIVE=1 HIDE_SECRETS=1 SEC_CONTACT='$SEC_CONTACT' bash" \
  || die "La instalación falló. Copia lo de arriba y pásaselo a Claude."

say "6 · Comprobación desde fuera"
if curl -fsSk --max-time 10 "https://$IP/health" >/dev/null; then ok "El motor responde en https://$IP"; else warn "No responde desde fuera todavía (puede tardar un minuto)."; fi

printf '\n\033[1;32m══════════ Servidor listo ══════════\033[0m\n'
cat <<EOF

IP del servidor: $IP     ·    Clave SSH: $KEY (en esta Cloud Shell)

Quedan 2 pasos, aquí mismo en la Cloud Shell:

1) Vincular Telegram (pegarás el token sin que se vea y enviarás /start a tu bot):
   ssh -t -i $KEY ubuntu@$IP "sudo bash /opt/inversum/engine/telegram-setup.sh"

2) Ver las 3 variables para Vercel (cópialas en Vercel → Settings → Environment Variables
   y luego haz Redeploy; NO las pegues en ningún chat):
   ssh -i $KEY ubuntu@$IP "sudo cat /opt/inversum/engine/vercel-env.txt"

EOF
