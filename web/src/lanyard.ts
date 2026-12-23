import { useEffect, useState } from "react";

export type Status = "online" | "idle" | "dnd" | "offline";

/** Estilo do nome de exibição no Discord (fonte, efeito e cores). */
export type NameStyle = {
  fontId: number | null;
  effectId: number | null;
  colors: number[];
};

/** O que identifica a conta; muda pouco, por isso fica em cache entre as visitas. */
export type Identity = {
  avatar: string | null;
  username: string | null;
  displayName: string | null;
  /** Hash da decoração do avatar. */
  decoration: string | null;
  nameStyle: NameStyle | null;
};

export type Spotify = {
  trackId: string;
  song: string;
  artist: string;
  art: string | null;
  start: number;
  end: number;
};

export type Activity = {
  /** 0 jogando, 1 ao vivo, 2 ouvindo, 3 assistindo, 5 competindo. */
  type: number;
  name: string;
  details: string | null;
  state: string | null;
  start: number | null;
  appId: string | null;
  art: string | null;
  badge: string | null;
};

/**
 * Uma coisa que a pessoa está fazendo agora. A chave é estável entre atualizações,
 * para a interface manter a seleção quando outra atividade começa ou termina.
 */
export type Entry =
  | { kind: "spotify"; key: string; spotify: Spotify }
  | { kind: "activity"; key: string; activity: Activity };

export type Presence = {
  identity: Identity;
  status: Status;
  /** O Spotify vem primeiro, depois as atividades na ordem do Discord. */
  entries: Entry[];
};

const SOCKET_URL = "wss://api.lanyard.rest/socket";
const REST_URL = "https://api.lanyard.rest/v1/users/";
const CACHE_KEY = "identity-v2";
const STATUSES: readonly string[] = ["online", "idle", "dnd", "offline"];

type Raw = Record<string, unknown>;

function isRaw(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
const number = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

function mapNameStyle(value: unknown): NameStyle | null {
  if (!isRaw(value)) return null;
  const colors = Array.isArray(value.colors) ? value.colors.filter((color): color is number => number(color) !== null) : [];
  return { fontId: number(value.font_id), effectId: number(value.effect_id), colors };
}

function mapIdentity(user: Raw | null): Identity {
  const id = text(user?.id);
  const hash = text(user?.avatar);
  const decoration = isRaw(user?.avatar_decoration_data) ? text(user.avatar_decoration_data.asset) : null;
  return {
    avatar: id && hash ? `https://cdn.discordapp.com/avatars/${id}/${hash}.${hash.startsWith("a_") ? "gif" : "webp"}?size=256` : null,
    username: text(user?.username),
    displayName: text(user?.display_name) ?? text(user?.global_name),
    decoration,
    nameStyle: mapNameStyle(user?.display_name_styles),
  };
}

/** Valida o que veio do localStorage; qualquer coisa fora do formato vira "sem cache". */
function readCachedIdentity(): Identity | null {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null");
    if (!isRaw(stored)) return null;
    return {
      avatar: text(stored.avatar),
      username: text(stored.username),
      displayName: text(stored.displayName),
      decoration: text(stored.decoration),
      nameStyle: mapNameStyle(
        isRaw(stored.nameStyle)
          ? { font_id: stored.nameStyle.fontId, effect_id: stored.nameStyle.effectId, colors: stored.nameStyle.colors }
          : null,
      ),
    };
  } catch {
    return null;
  }
}

/** Converte a chave de imagem de uma atividade (Rich Presence) em uma URL do CDN do Discord. */
function assetUrl(appId: string | null, key: unknown): string | null {
  const value = text(key);
  if (!value) return null;
  if (value.startsWith("mp:external/")) return `https://media.discordapp.net/external/${value.slice("mp:external/".length)}`;
  if (value.startsWith("mp:attachments/")) return `https://media.discordapp.net/attachments/${value.slice("mp:attachments/".length)}`;
  // `spotify:`, `youtube:`, `twitch:` e afins não são imagens do CDN.
  if (value.includes(":")) return null;
  return appId ? `https://cdn.discordapp.com/app-assets/${appId}/${value}.png?size=160` : null;
}

function mapSpotify(raw: Raw): Spotify | null {
  if (raw.listening_to_spotify !== true || !isRaw(raw.spotify)) return null;
  const { spotify } = raw;
  const times = isRaw(spotify.timestamps) ? spotify.timestamps : null;
  const start = number(times?.start);
  const end = number(times?.end);
  const song = text(spotify.song);
  const trackId = text(spotify.track_id);
  if (start === null || end === null || end <= start || !song || !trackId) return null;
  return {
    trackId,
    song,
    artist: (text(spotify.artist) ?? "").replaceAll("; ", ", "),
    art: text(spotify.album_art_url),
    start,
    end,
  };
}

function mapActivity(item: unknown, hasSpotify: boolean): Activity | null {
  if (!isRaw(item)) return null;
  const type = number(item.type);
  const name = text(item.name);
  // O tipo 4 é o status personalizado; o Spotify já aparece no próprio bloco.
  if (type === null || type === 4 || !name) return null;
  if (hasSpotify && name === "Spotify") return null;
  const times = isRaw(item.timestamps) ? item.timestamps : null;
  const appId = text(item.application_id);
  const assets = isRaw(item.assets) ? item.assets : null;
  const large = assetUrl(appId, assets?.large_image);
  const small = assetUrl(appId, assets?.small_image);
  return {
    type,
    name,
    details: text(item.details),
    state: text(item.state),
    start: number(times?.start),
    appId,
    art: large ?? small,
    // O selo só faz sentido quando há uma imagem grande para ele acompanhar.
    badge: large ? small : null,
  };
}

function mapEntries(raw: Raw): Entry[] {
  const entries: Entry[] = [];
  const taken = new Set<string>();
  // Duas atividades iguais (o mesmo jogo aberto duas vezes) ganham um sufixo para a chave não colidir.
  const add = (entry: Entry) => {
    let key = entry.key;
    for (let copy = 1; taken.has(key); copy += 1) key = `${entry.key}#${copy}`;
    taken.add(key);
    entries.push({ ...entry, key });
  };

  const spotify = mapSpotify(raw);
  if (spotify) add({ kind: "spotify", key: `spotify:${spotify.trackId}`, spotify });

  for (const item of Array.isArray(raw.activities) ? raw.activities : []) {
    const activity = mapActivity(item, spotify !== null);
    if (activity) add({ kind: "activity", key: `${activity.type}:${activity.appId ?? ""}:${activity.name}`, activity });
  }
  return entries;
}

export function mapPresence(raw: unknown): Presence | null {
  if (!isRaw(raw) || typeof raw.discord_status !== "string" || !STATUSES.includes(raw.discord_status)) return null;
  return {
    identity: mapIdentity(isRaw(raw.discord_user) ? raw.discord_user : null),
    status: raw.discord_status as Status,
    entries: mapEntries(raw),
  };
}

type State = {
  presence: Presence | null;
  /** A presença ao vivo quando existe; senão, a última identidade guardada. */
  identity: Identity | null;
  ready: boolean;
};

/**
 * Presença ao vivo do Discord pelo Lanyard. `ready` vira true na primeira resposta
 * ou após alguns segundos, para a interface saber se deve mostrar o aviso de indisponível.
 */
export function useLanyard(discordId: string): State {
  const [state, setState] = useState<State>(() => ({ presence: null, identity: readCachedIdentity(), ready: false }));

  useEffect(() => {
    if (!/^\d{5,}$/.test(discordId)) return;

    let disposed = false;
    let socket: WebSocket | null = null;
    let heartbeat = 0;
    let reconnect = 0;
    let attempts = 0;
    const controller = new AbortController();

    const apply = (raw: unknown) => {
      const presence = mapPresence(raw);
      if (disposed || !presence) return;
      setState({ presence, identity: presence.identity, ready: true });
      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(presence.identity));
      } catch {
        // Sem armazenamento (modo privado, cota cheia): o site só perde o cache.
      }
    };

    const readyTimer = window.setTimeout(() => {
      if (!disposed) setState((current) => (current.ready ? current : { ...current, ready: true }));
    }, 4000);

    // Primeira pintura rápida; depois o WebSocket mantém tudo atualizado.
    fetch(`${REST_URL}${discordId}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: unknown) => {
        if (isRaw(body) && body.success === true) apply(body.data);
      })
      .catch(() => undefined);

    const connect = () => {
      const current = new WebSocket(SOCKET_URL);
      socket = current;
      current.onopen = () => {
        attempts = 0;
      };
      current.onmessage = (event) => {
        let message: unknown;
        try {
          message = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (!isRaw(message)) return;
        if (message.op === 1) {
          const interval = isRaw(message.d) ? number(message.d.heartbeat_interval) : null;
          window.clearInterval(heartbeat);
          heartbeat = window.setInterval(() => {
            if (current.readyState === WebSocket.OPEN) current.send(JSON.stringify({ op: 3 }));
          }, interval ?? 30000);
          current.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordId } }));
        } else if (message.op === 0 && (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE")) {
          // Com `subscribe_to_id`, o INIT_STATE já traz a presença, sem mapa de IDs.
          apply(message.d);
        }
      };
      current.onclose = () => {
        window.clearInterval(heartbeat);
        if (disposed) return;
        reconnect = window.setTimeout(connect, Math.min(30000, 1000 * 2 ** attempts));
        attempts += 1;
      };
    };
    connect();

    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(readyTimer);
      window.clearTimeout(reconnect);
      window.clearInterval(heartbeat);
      if (socket) {
        socket.onmessage = null;
        socket.onclose = null;
        // Fechar um socket ainda conectando gera erro no console (StrictMode monta duas vezes).
        if (socket.readyState === WebSocket.CONNECTING) {
          const pending = socket;
          pending.onopen = () => pending.close();
        } else {
          socket.close();
        }
      }
    };
  }, [discordId]);

  return state;
}
