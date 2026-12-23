# lain // present day — build do SPA (Vite) + runtime Node (servidor próprio) + cloudflared (túnel)

# ---------- build do site ----------
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN npm install -g pnpm@12.29.0
COPY web/package.json web/pnpm-lock.yaml ./web/
RUN cd web && pnpm install --frozen-lockfile
COPY web ./web
RUN cd web && pnpm build

# ---------- runtime ----------
FROM node:22-bookworm-slim
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates wget \
 && wget -q -O /usr/local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
 && chmod +x /usr/local/bin/cloudflared \
 && apt-get purge -y wget && apt-get autoremove -y && apt-get clean && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/web/dist ./web/dist
COPY server ./server
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENV PORT=80 DATA_DIR=/data
EXPOSE 80
ENTRYPOINT ["/entrypoint.sh"]
