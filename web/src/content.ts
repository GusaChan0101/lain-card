import type { Text } from "./i18n.ts";

/**
 * Conteúdo do site. Os valores aqui são o PADRÃO (fallback). Em produção, o site carrega o
 * conteúdo editável de `/api/content` (preenchido pelo painel admin) e o injeta em
 * `window.__SITE_CONTENT__` antes de montar a interface — veja `bootstrap.ts`.
 */

export type SocialLink = {
  id: "discord" | "spotify" | "roblox" | "github" | "youtube" | "site";
  label: Text;
  tip?: Text;
  /** `copy` copia o usuário do Discord; `link` abre a URL. */
  action: "copy" | "link";
  value: string;
  /** Cor da marca, usada quando o ícone recebe o mouse. */
  brand: string;
};

/** Trecho ilustrativo que aparece sendo digitado no fundo da capa de um projeto. */
export type CodeSample = {
  lang: "html" | "ts" | "rs" | "java";
  text: string;
};

export type Project = {
  id: string;
  title: string;
  role: Text;
  year: string;
  summary: Text;
  stack: string[];
  href: string;
  accent: string;
  cover?: string;
  mark?: string;
  code?: CodeSample;
  inProgress?: boolean;
};

type SiteContent = {
  profile: {
    siteTitle: string;
    name: string;
    handle: string;
    discordId: string;
    avatar: string;
    bio: Text;
    timeZone: string;
    timeZoneLabel: Text;
  };
  background: { video: string; poster?: string } | null;
  music: { src: string; cover?: string; title: string; lyrics?: string } | null;
  links: SocialLink[];
  projects: Project[];
};

/** Padrão (usado quando `/api/content` falha ou ainda não foi configurado). */
const DEFAULTS: SiteContent = {
  profile: {
    siteTitle: "lain",
    name: "lain",
    handle: "8m75",
    discordId: "237708736431390720",
    avatar: "/avatar.webp",
    bio: {
      pt: "e você não está sozinho. presente dia, presente tempo. eu vivo na Wired — entre fios, protocolos e o barulho do mundo conectado. se você se lembra de mim, então eu existo.",
      en: "and you aren't alone. present day, present time. i live in the Wired — between wires, protocols and the noise of the connected world. if you remember me, then i exist.",
    },
    timeZone: "America/Sao_Paulo",
    timeZoneLabel: { pt: "Horário de Brasília", en: "Brasília time" },
  },
  background: { video: "/background.mp4", poster: "/background-poster.jpg" },
  music: null,
  links: [
    { id: "discord", label: { pt: "Copiar usuário do Discord", en: "Copy Discord username" }, tip: { pt: "Discord", en: "Discord" }, action: "copy", value: "8m75", brand: "#5865f2" },
    { id: "github", label: { pt: "GitHub", en: "GitHub" }, action: "link", value: "https://github.com/GusaChan0101", brand: "#f0f6fc" },
  ],
  projects: [
    {
      id: "exemplo",
      title: "meu-projeto",
      role: { pt: "Projeto", en: "Project" },
      year: "2026",
      summary: { pt: "Edite isto no painel admin — adicione seus projetos reais aqui.", en: "Edit this in the admin panel — add your real projects here." },
      stack: ["TypeScript"],
      href: "https://github.com/GusaChan0101",
      accent: "#79c6c9",
    },
  ],
};

/** Logos locais (Devicon, licença MIT em public/logos/DEVICON-LICENSE.txt). */
export const technologies: Record<string, { logo: string; mono?: boolean; zoom?: number }> = {
  HTML: { logo: "/logos/html5.svg" },
  CSS: { logo: "/logos/css3.svg" },
  JavaScript: { logo: "/logos/javascript.svg" },
  TypeScript: { logo: "/logos/typescript.svg" },
  Python: { logo: "/logos/python.svg" },
  Rust: { logo: "/logos/rust.svg", mono: true },
  Java: { logo: "/logos/java.svg", zoom: 1.45 },
};

declare global {
  interface Window {
    __SITE_CONTENT__?: Partial<SiteContent>;
  }
}

/** Mescla o conteúdo vindo do servidor sobre o padrão. */
function resolve(): SiteContent {
  const rt = typeof window !== "undefined" ? window.__SITE_CONTENT__ : undefined;
  if (!rt || typeof rt !== "object") return DEFAULTS;
  return {
    profile: { ...DEFAULTS.profile, ...(rt.profile ?? {}) },
    background: rt.background !== undefined ? rt.background : DEFAULTS.background,
    music: rt.music !== undefined ? rt.music : DEFAULTS.music,
    links: Array.isArray(rt.links) ? rt.links : DEFAULTS.links,
    projects: Array.isArray(rt.projects) ? rt.projects : DEFAULTS.projects,
  };
}

const C = resolve();

export const profile = C.profile;
export const background = C.background;
export const music = C.music;
export const links = C.links;
export const projects = C.projects;
