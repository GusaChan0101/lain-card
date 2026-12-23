#!/bin/sh
set -e
if [ -n "$CLOUDFLARE_TUNNEL_TOKEN" ]; then
  echo "[entrypoint] iniciando cloudflared..."
  cloudflared tunnel --no-autoupdate run --token "$CLOUDFLARE_TUNNEL_TOKEN" &
fi
echo "[entrypoint] iniciando servidor node..."
exec node /app/server/index.js
