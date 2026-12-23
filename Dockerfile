# lain // present day — nginx + cloudflared (túnel por app)
FROM nginx:alpine

# cloudflared para o túnel dedicado (exposição via Cloudflare Tunnel)
RUN apk add --no-cache wget ca-certificates \
 && wget -q -O /usr/local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
 && chmod +x /usr/local/bin/cloudflared

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# site estático
COPY index.html /usr/share/nginx/html/index.html
# fundo em vídeo licenciado (Pixabay Content License) + poster
COPY wired.mp4 /usr/share/nginx/html/wired.mp4
COPY wired-poster.jpg /usr/share/nginx/html/wired-poster.jpg

EXPOSE 80
ENTRYPOINT ["/entrypoint.sh"]
