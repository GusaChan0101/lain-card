# lain // present day — nginx + cloudflared (túnel por app)
FROM nginx:alpine

# cloudflared para o túnel dedicado (exposição via Cloudflare Tunnel)
RUN apk add --no-cache wget ca-certificates \
 && wget -q -O /usr/local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
 && chmod +x /usr/local/bin/cloudflared

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# site estático (adicione aqui outros assets, ex.: COPY duvet.mp3 /usr/share/nginx/html/)
COPY index.html /usr/share/nginx/html/index.html

EXPOSE 80
ENTRYPOINT ["/entrypoint.sh"]
