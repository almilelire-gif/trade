#!/usr/bin/env bash
# Actualización automática (la lanza un temporizador de systemd cada 10 minutos).
# Solo reconstruye si hay cambios nuevos en la rama configurada.
set -euo pipefail
DIR=/opt/inversum
ENGINE="$DIR/engine"
BRANCH=$(cat "$ENGINE/.branch" 2>/dev/null || echo main)

git -C "$DIR" fetch -q origin "$BRANCH"
LOCAL=$(git -C "$DIR" rev-parse HEAD)
REMOTE=$(git -C "$DIR" rev-parse "origin/$BRANCH")
if [ "$LOCAL" = "$REMOTE" ]; then exit 0; fi

# Solo hace falta reconstruir si cambió algo que usa el motor.
CHANGED=$(git -C "$DIR" diff --name-only "$LOCAL" "$REMOTE" -- engine src/lib src/services/nlp | wc -l)
git -C "$DIR" reset -q --hard "origin/$BRANCH"
if [ "$CHANGED" -gt 0 ]; then
  cd "$ENGINE"
  docker compose up -d --build --remove-orphans
  docker image prune -f >/dev/null
  echo "Motor actualizado a $(git -C "$DIR" log -1 --format='%h %s')"
fi
