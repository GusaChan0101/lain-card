#!/bin/sh
set -e
# sobe o túnel do Cloudflare se o token estiver presente; depois o nginx em foreground
if [ -n "$CLOUDFLARE_TUNNEL_TOKEN" ]; then
  echo "[entrypoint] iniciando cloudflared..."
  cloudflared tunnel --no-autoupdate run --token "$CLOUDFLARE_TUNNEL_TOKEN" &
fi
exec nginx -g 'daemon off;'
