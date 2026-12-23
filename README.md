# lain // present day

Cartão de perfil (biolink) com estética *Serial Experiments Lain* — fundo CRT/glitch,
relógio ao vivo, player de música, presença do Discord em tempo real e painel de projetos.

Página única e estática (`index.html`), sem build. Deploy no Dokploy via Docker (nginx).

## Configuração

No topo do `<script>` em `index.html`:

| Variável      | O que faz                                                                 |
|---------------|---------------------------------------------------------------------------|
| `AVATAR_URL`  | Link de uma imagem de avatar. Vazio = usa o avatar do Discord ou o emblema.|
| `TRACK_SRC`   | Caminho de um `.mp3` para o player. Vazio = ambiente sintetizado da Wired. |
| `DISCORD_ID`  | Seu ID do Discord. Puxa avatar + status ao vivo via [Lanyard](https://github.com/Phineas/lanyard). |

> Para o Discord ao vivo funcionar, entre no servidor **discord.gg/lanyard** (é como a API lê sua presença).

## Rodar local

```bash
docker build -t lain-card .
docker run --rm -p 8080:80 lain-card
# abre http://localhost:8080
```

## Deploy (Dokploy)

- Aplicação do tipo **Dockerfile** apontando para este repositório.
- Domínio: `lain.devshy.ru` (Let's Encrypt), porta `80`.
- CI/CD: o workflow `.github/workflows/deploy.yml` aciona o redeploy a cada push na `main`
  (configure o secret `DOKPLOY_WEBHOOK_URL`).

---

Créditos: inspirado na estética de *Serial Experiments Lain*. Arte e áudio do cartão são originais.
