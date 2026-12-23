"use strict";
/**
 * Servidor do lain-card: serve o SPA (dist/), a API de conteúdo/visitas e o painel admin
 * protegido por OAuth do Discord (num caminho aleatório). Sem dependências externas.
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 80);
const DIST = path.join(__dirname, "..", "web", "dist");
const DATA_DIR = process.env.DATA_DIR || "/data";
const CONTENT_FILE = path.join(DATA_DIR, "content.json");
const VIEWS_FILE = path.join(DATA_DIR, "views.json");
const DEFAULT_CONTENT = path.join(__dirname, "default-content.json");

const ADMIN_PATH = (process.env.ADMIN_PATH || "/p-d11a9181f9e2").replace(/\/+$/, "");
const ADMIN_DISCORD_ID = process.env.ADMIN_DISCORD_ID || "237708736431390720";
const CLIENT_ID = process.env.DISCORD_CLIENT_ID || "";
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || "";
const PUBLIC_ORIGIN = (process.env.PUBLIC_ORIGIN || "https://lain.devshy.ru").replace(/\/+$/, "");
const REDIRECT_URI = `${PUBLIC_ORIGIN}${ADMIN_PATH}/callback`;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch { /* volume ausente: salvamentos ficam em memória */ }

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".gif": "image/gif", ".mp4": "video/mp4", ".mp3": "audio/mpeg",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "font-src 'self'",
  "img-src 'self' data: blob: https://cdn.discordapp.com https://media.discordapp.net https://i.scdn.co",
  "media-src 'self'",
  "connect-src 'self' https://api.lanyard.rest wss://api.lanyard.rest https://discord.com",
  "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", "object-src 'none'",
].join("; ");

function securityHeaders(res, { admin = false } = {}) {
  res.setHeader("Content-Security-Policy", admin ? CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'") : CSP);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; } };
function loadContent() {
  const stored = readJson(CONTENT_FILE, null);
  if (stored && typeof stored === "object") return stored;
  return readJson(DEFAULT_CONTENT, {});
}
let memContent = null; // usado se o volume não for gravável
function saveContent(obj) {
  memContent = obj;
  try { fs.writeFileSync(CONTENT_FILE, JSON.stringify(obj, null, 2)); return true; } catch { return false; }
}
function currentContent() { return memContent || loadContent(); }

// ---------- cookies / sessão ----------
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verify(token) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (data.exp && Date.now() < data.exp) return data;
  } catch { /* inválido */ }
  return null;
}
function isAdmin(req) {
  const session = verify(parseCookies(req).adm);
  return session && session.id === ADMIN_DISCORD_ID;
}

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, headers);
  res.end(body);
};
const sendJson = (res, status, obj) => send(res, status, JSON.stringify(obj), { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/") rel = "/index.html";
  const full = path.join(DIST, path.normalize(rel));
  if (!full.startsWith(DIST)) return send(res, 403, "forbidden");
  fs.stat(full, (err, stat) => {
    if (!err && stat.isFile()) {
      securityHeaders(res);
      res.setHeader("Content-Type", MIME[path.extname(full)] || "application/octet-stream");
      res.setHeader("Cache-Control", rel === "/index.html" ? "no-cache" : "public, max-age=86400");
      fs.createReadStream(full).pipe(res);
    } else {
      // SPA fallback
      securityHeaders(res);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      fs.createReadStream(path.join(DIST, "index.html")).pipe(res);
    }
  });
}

// ---------- admin ----------
function adminPage() {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>admin // lain</title>
<style>
  body{margin:0;background:#0a0a0a;color:#d8c29a;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;padding:24px}
  h1{color:#79c6c9;font-size:18px;margin:0 0 4px} p{color:#8f7c5e;margin:4px 0 16px}
  textarea{width:100%;box-sizing:border-box;min-height:62vh;background:#111;color:#e4cfa6;border:1px solid #2a2320;border-radius:8px;padding:12px;font:13px/1.5 ui-monospace,monospace}
  .row{display:flex;gap:10px;align-items:center;margin-top:12px;flex-wrap:wrap}
  button{background:#d11a21;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-weight:600;cursor:pointer}
  button.ghost{background:#1a1613;color:#d8c29a;border:1px solid #2a2320}
  a{color:#79c6c9} .msg{margin-left:auto}
</style></head><body>
<h1>painel admin</h1>
<p>edite o JSON do conteúdo do site e salve. abre em <a href="/" target="_blank">lain.devshy.ru</a>. <a href="${ADMIN_PATH}/logout">sair</a></p>
<textarea id="j" spellcheck="false"></textarea>
<div class="row">
  <button id="save">salvar</button>
  <button class="ghost" id="reload">recarregar</button>
  <span class="msg" id="msg"></span>
</div>
<script>
const j=document.getElementById('j'),msg=document.getElementById('msg');
async function load(){const r=await fetch('/api/content',{cache:'no-store'});j.value=JSON.stringify(await r.json(),null,2);msg.textContent='carregado';}
document.getElementById('reload').onclick=load;
document.getElementById('save').onclick=async()=>{let d;try{d=JSON.parse(j.value)}catch(e){msg.textContent='JSON inválido: '+e.message;return}
 const r=await fetch('/api/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
 msg.textContent=r.ok?'salvo ✓':'erro '+r.status+(r.status===401?' (faça login)':'');};
load();
</script></body></html>`;
}

function handleAdmin(req, res, urlPath) {
  const sub = urlPath.slice(ADMIN_PATH.length) || "/";
  const u = new URL(req.url, PUBLIC_ORIGIN);

  if (sub === "/logout") {
    return send(res, 302, "", { "Set-Cookie": "adm=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax", Location: ADMIN_PATH });
  }
  if (sub === "/callback") {
    const code = u.searchParams.get("code");
    if (!code) return send(res, 400, "sem code");
    if (!CLIENT_ID || !CLIENT_SECRET) return send(res, 503, "OAuth não configurado (defina DISCORD_CLIENT_ID/SECRET no Dokploy).");
    const form = new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI });
    fetch("https://discord.com/api/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("token")))
      .then((tok) => fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${tok.access_token}` } }))
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("me")))
      .then((me) => {
        if (me.id !== ADMIN_DISCORD_ID) return send(res, 403, "Essa conta do Discord não é o admin.");
        const token = sign({ id: me.id, exp: Date.now() + 7 * 24 * 3600 * 1000 });
        send(res, 302, "", { "Set-Cookie": `adm=${token}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax`, Location: ADMIN_PATH });
      })
      .catch(() => send(res, 502, "Falha no login com Discord."));
    return;
  }
  // entrada do admin
  if (isAdmin(req)) {
    securityHeaders(res, { admin: true });
    return send(res, 200, adminPage(), { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  }
  if (!CLIENT_ID) return send(res, 503, "OAuth não configurado. Defina DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET e SESSION_SECRET no Dokploy.");
  const auth = new URL("https://discord.com/oauth2/authorize");
  auth.searchParams.set("client_id", CLIENT_ID);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "identify");
  auth.searchParams.set("redirect_uri", REDIRECT_URI);
  send(res, 302, "", { Location: auth.toString() });
}

// ---------- views ----------
function handleViews(req, res) {
  const cookies = parseCookies(req);
  const data = globalThis.__views || readJson(VIEWS_FILE, { count: 0, seen: [] });
  let vid = cookies.v;
  let isNew = false;
  if (!vid) { vid = crypto.randomBytes(8).toString("hex"); isNew = true; }
  if (!data.seen.includes(vid)) { data.seen.push(vid); data.count = data.seen.length; }
  globalThis.__views = data;
  try { fs.writeFileSync(VIEWS_FILE, JSON.stringify(data)); } catch { /* sem volume */ }
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (isNew) headers["Set-Cookie"] = `v=${vid}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
  send(res, 200, JSON.stringify({ count: data.count }), headers);
}

// ---------- roteador ----------
const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/content") {
    if (req.method === "GET") { securityHeaders(res); return sendJson(res, 200, currentContent()); }
    if (req.method === "PUT") {
      if (!isAdmin(req)) return sendJson(res, 401, { error: "não autorizado" });
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 512 * 1024) req.destroy(); });
      req.on("end", () => {
        let obj; try { obj = JSON.parse(body); } catch { return sendJson(res, 400, { error: "JSON inválido" }); }
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return sendJson(res, 400, { error: "formato inválido" });
        saveContent(obj);
        sendJson(res, 200, { ok: true });
      });
      return;
    }
    return sendJson(res, 405, { error: "método não permitido" });
  }

  if (urlPath === "/api/views" && req.method === "POST") return handleViews(req, res);

  if (urlPath === ADMIN_PATH || urlPath.startsWith(ADMIN_PATH + "/")) return handleAdmin(req, res, urlPath);

  if (req.method === "GET" || req.method === "HEAD") return serveStatic(req, res, urlPath);
  send(res, 405, "método não permitido");
});

server.listen(PORT, () => console.log(`[lain-card] servindo em :${PORT} | admin em ${ADMIN_PATH}`));
