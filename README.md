# lain // present day

Biolink/perfil no estilo *sword.wtf* (base cedida pelo autor, sem os dados pessoais dele),
re-montado como app próprio com **painel admin** para editar o conteúdo.

- **Site:** https://lain.devshy.ru
- **Painel admin:** https://lain.devshy.ru/p-d11a9181f9e2  (login via Discord, travado no seu ID)

## Estrutura

```
web/        SPA em React + Vite (o visual)
  src/      componentes, content.ts (padrão/fallback do conteúdo)
server/     servidor Node (sem deps): serve o site + API + admin
  index.js
  default-content.json   conteúdo padrão (editável pelo admin)
Dockerfile  build do SPA + runtime Node + cloudflared (túnel)
```

O conteúdo editável (perfil, bio, links, projetos, fundo, música) vive em `/data/content.json`
(preenchido pelo admin). O site carrega de `/api/content`; se faltar, usa o padrão.

## Variáveis de ambiente (no Dokploy)

| Var | Para quê |
|-----|----------|
| `CLOUDFLARE_TUNNEL_TOKEN` | túnel Cloudflare (já configurado) |
| `ADMIN_PATH` | caminho do painel (ex.: `/p-d11a9181f9e2`) |
| `ADMIN_DISCORD_ID` | só esse ID do Discord entra no admin |
| `PUBLIC_ORIGIN` | `https://lain.devshy.ru` (usado no redirect do OAuth) |
| `SESSION_SECRET` | assina o cookie de sessão |
| `DISCORD_CLIENT_ID` | **você cria** (veja abaixo) |
| `DISCORD_CLIENT_SECRET` | **você cria** (veja abaixo) |

## Ligar o login do admin (Discord OAuth)

1. https://discord.com/developers/applications → **New Application**.
2. Em **OAuth2** → copie o **Client ID** e gere o **Client Secret**.
3. Em **OAuth2 → Redirects**, adicione exatamente:
   `https://lain.devshy.ru/p-d11a9181f9e2/callback`
4. No Dokploy (app `lain-card`), defina `DISCORD_CLIENT_ID` e `DISCORD_CLIENT_SECRET` e **redeploy**.
5. Acesse o painel, clique para entrar com Discord. Só o seu ID (`ADMIN_DISCORD_ID`) é aceito.

Enquanto não configurar, o site funciona normal; só o `/p-...` responde "OAuth não configurado".

## Persistência

Para o conteúdo sobreviver a redeploys, monte um volume em `/data` no Dokploy.
Sem volume, o site funciona e o admin salva em memória (zera no próximo deploy de código).

## Dev local

```
cd web && pnpm install && pnpm build
cd .. && PUBLIC_ORIGIN=http://localhost:8791 PORT=8791 ADMIN_PATH=/p-d11a9181f9e2 node server/index.js
```
