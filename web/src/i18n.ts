import { createContext, useContext } from "react";

export type Lang = "pt" | "en";
/** Um texto nos dois idiomas, para o conteúdo editável (bio, resumos dos projetos). */
export type Text = Record<Lang, string>;

export const STORAGE_KEY = "lang-v1";

/**
 * Fusos horários de países que falam português: o fuso é o jeito de saber o país da pessoa sem
 * pedir nada a ninguém. Uma consulta de IP mandaria o endereço do visitante a um serviço de terceiros,
 * atrasaria a página (e mostraria o idioma errado por um instante) e erra com VPN do mesmo jeito.
 */
const PORTUGUESE_ZONES = new Set([
  // Brasil
  "America/Sao_Paulo",
  "America/Bahia",
  "America/Fortaleza",
  "America/Recife",
  "America/Belem",
  "America/Manaus",
  "America/Cuiaba",
  "America/Campo_Grande",
  "America/Porto_Velho",
  "America/Boa_Vista",
  "America/Rio_Branco",
  "America/Araguaina",
  "America/Maceio",
  "America/Santarem",
  "America/Eirunepe",
  "America/Noronha",
  // Portugal e países lusófonos
  "Europe/Lisbon",
  "Atlantic/Azores",
  "Atlantic/Madeira",
  "Atlantic/Cape_Verde",
  "Africa/Luanda",
  "Africa/Maputo",
  "Africa/Bissau",
  "Africa/Sao_Tome",
  "Asia/Dili",
]);

/**
 * Decide o idioma: a escolha manual vale sempre; depois, o país (pelo fuso); depois, o primeiro
 * idioma do navegador. Quem não estiver em um país lusófono nem usar o navegador em português vê inglês.
 */
export function detectLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "pt" || saved === "en") return saved;
  } catch {
    // Sem acesso ao armazenamento: segue para a detecção.
  }
  let zone = "";
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // Navegador sem Intl completo: o idioma do navegador decide.
  }
  if (PORTUGUESE_ZONES.has(zone) || zone.startsWith("Brazil/")) return "pt";
  const first = window.navigator.languages?.[0] ?? window.navigator.language ?? "";
  return /^pt\b/i.test(first) ? "pt" : "en";
}

const pt = {
  cardLabel: "Cartão de perfil",
  projects: "Projetos",
  profile: "Perfil",
  links: "Redes",
  copied: "Usuário copiado",
  copyFailed: "Não foi possível copiar",
  listeningNow: "Ouvindo agora",
  playing: "Jogando",
  live: "Ao vivo",
  listening: "Ouvindo",
  watching: "Assistindo",
  competing: "Competindo",
  activity: "Atividade",
  activities: "Atividades",
  previousActivity: "Atividade anterior",
  nextActivity: "Próxima atividade",
  trackProgress: "Progresso da música",
  of: "de",
  online: "Online",
  idle: "Ausente",
  dnd: "Não perturbe",
  offline: "Offline",
  presenceUnavailable: "Presença do Discord indisponível",
  inProgress: "Em andamento",
  viewCode: "Ver código",
  openSite: "Abrir site",
  technologies: "Tecnologias",
  switchLanguage: "Mudar o idioma para inglês",
  otherLanguage: "EN",
  localTime: "Hora local",
  description: "Sword: tecnologia, anime e matemática. Perfil e projetos.",
  playerLabel: "Player de música",
  playerHide: "Esconder o player de música",
  playerShow: "Mostrar o player de música",
  play: "Tocar",
  pause: "Pausar",
  back10: "Voltar 10 segundos",
  forward10: "Avançar 10 segundos",
  seek: "Posição na música",
  volume: "Volume",
  mute: "Silenciar",
  unmute: "Reativar o som",
  lyrics: "Letra",
  backgroundPause: "Pausar o vídeo de fundo",
  backgroundPlay: "Retomar o vídeo de fundo",
  enter: "clique para entrar",
  visitors: "visitantes únicos",
};

export type Dictionary = Record<keyof typeof pt, string>;

const en: Dictionary = {
  cardLabel: "Profile card",
  projects: "Projects",
  profile: "Profile",
  links: "Links",
  copied: "Username copied",
  copyFailed: "Couldn't copy",
  listeningNow: "Listening now",
  playing: "Playing",
  live: "Live",
  listening: "Listening",
  watching: "Watching",
  competing: "Competing",
  activity: "Activity",
  activities: "Activities",
  previousActivity: "Previous activity",
  nextActivity: "Next activity",
  trackProgress: "Track progress",
  of: "of",
  online: "Online",
  idle: "Away",
  dnd: "Do not disturb",
  offline: "Offline",
  presenceUnavailable: "Discord presence unavailable",
  inProgress: "In progress",
  viewCode: "View code",
  openSite: "Open site",
  technologies: "Technologies",
  switchLanguage: "Switch the language to Portuguese",
  otherLanguage: "PT",
  localTime: "Local time",
  description: "Sword: technology, anime and math. Profile and projects.",
  playerLabel: "Music player",
  playerHide: "Hide the music player",
  playerShow: "Show the music player",
  play: "Play",
  pause: "Pause",
  back10: "Back 10 seconds",
  forward10: "Forward 10 seconds",
  seek: "Position in the song",
  volume: "Volume",
  mute: "Mute",
  unmute: "Unmute",
  lyrics: "Lyrics",
  backgroundPause: "Pause the background video",
  backgroundPlay: "Resume the background video",
  enter: "click to enter",
  visitors: "unique visitors",
};

export type UiKey = keyof Dictionary;

export type LangContextValue = {
  lang: Lang;
  /** Código para `Intl` e `<html lang>`. */
  locale: string;
  setLang: (lang: Lang) => void;
  /** Texto da interface. */
  t: (key: UiKey) => string;
  /** Escolhe o idioma atual de um texto do conteúdo. */
  text: (value: Text) => string;
};

export const LangContext = createContext<LangContextValue | null>(null);

/** Código para `Intl` e `<html lang>`. */
export const localeOf = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en-US");

export const dictionaries: Record<Lang, Dictionary> = { pt, en };

export function useLang(): LangContextValue {
  const value = useContext(LangContext);
  if (!value) throw new Error("useLang precisa estar dentro de <LangProvider>");
  return value;
}
