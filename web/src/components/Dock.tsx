import styles from "../styles.module.css";
import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { background, music } from "../content.ts";
import { useLang } from "../i18n.ts";
import { outline, type Span } from "../silhouette.ts";
import { asBoolean, usePersisted } from "../usePersisted.ts";
import { ChevronUpIcon, VideoPausedIcon, VideoPlayingIcon } from "./icons.tsx";
import { MusicPlayer } from "./MusicPlayer.tsx";

/** Altura das abas penduradas no cartão; igual a `--tab-h` no CSS. */
const TAB_HEIGHT = 26;

type DockProps = {
  /** O cartão principal: o vidro e a borda acompanham o tamanho dele. */
  cardRef: RefObject<HTMLElement | null>;
  backgroundPaused: boolean;
  onToggleBackground: () => void;
};

/**
 * Tudo o que acompanha o cartão principal: o vidro e a borda animada (que desenham o cartão e as abas
 * como um contorno só), as abas (a setinha do player e o botão do vídeo de fundo) e o player de música
 * logo abaixo. O dock é absoluto em relação ao cartão, então abrir ou fechar o player não mexe nele.
 */
export function Dock({ cardRef, backgroundPaused, onToggleBackground }: DockProps) {
  const { t } = useLang();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = usePersisted("player-open-v1", true, asBoolean);
  const [failed, setFailed] = useState(false);
  const glass = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const track = failed ? null : music;
  // Com "menos movimento" o vídeo nem toca, então não há o que pausar.
  const hasBackground = background !== null && !reduceMotion;

  /** Recalcula o contorno a partir do tamanho do cartão e de onde as abas estão de fato na tela. */
  const paint = useCallback(() => {
    const card = cardRef.current;
    const fill = glass.current;
    const stroke = ring.current;
    if (!card || !fill || !stroke) return;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const tabs: Span[] = [...(bar.current?.querySelectorAll<HTMLElement>("[data-tab]") ?? [])].map((tab) => ({
      from: tab.offsetLeft,
      to: tab.offsetLeft + tab.offsetWidth,
    }));
    const shape = outline(width, height, TAB_HEIGHT, tabs);
    fill.style.clipPath = `path("${shape.outer}")`;
    stroke.style.clipPath = `path(evenodd, "${shape.ring}")`;
    fill.style.height = stroke.style.height = `${shape.bottom}px`;
    if (stroke.parentElement) stroke.parentElement.style.height = `${shape.bottom}px`;
    // O centro dos arcos da borda continua sendo o centro do cartão, com ou sem abas.
    stroke.style.setProperty("--cy", `${height / 2}px`);
  }, [cardRef]);

  // O observador dispara a cada quadro enquanto a altura do cartão anima (Perfil ↔ Projetos),
  // então o contorno acompanha a transição.
  useLayoutEffect(() => {
    paint();
    const card = cardRef.current;
    if (!card) return;
    const observer = new ResizeObserver(paint);
    observer.observe(card);
    return () => observer.disconnect();
  }, [cardRef, paint, track, hasBackground]);

  return (
    <>
      <div ref={glass} className={styles["deck-glass"]} aria-hidden="true" />
      <div className={styles["deck-ring"]} aria-hidden="true">
        <div ref={ring} className={styles["deck-ring-line"]} />
      </div>
      {track || hasBackground ? (
        <div className={styles.dock} data-open={track && open ? "true" : "false"}>
          <div ref={bar} className={styles["dock-bar"]}>
            {track ? (
              <button
                type="button"
                data-tab
                className={styles["dock-tab"] + " " + styles["dock-handle"]}
                aria-expanded={open}
                aria-controls="music-player"
                aria-label={open ? t("playerHide") : t("playerShow")}
                onClick={() => setOpen(!open)}
              >
                <ChevronUpIcon />
              </button>
            ) : null}
            {hasBackground ? (
              <button
                type="button"
                data-tab
                className={styles["dock-tab"] + " " + styles["dock-bg"]}
                aria-label={backgroundPaused ? t("backgroundPlay") : t("backgroundPause")}
                onClick={onToggleBackground}
              >
                {backgroundPaused ? <VideoPausedIcon /> : <VideoPlayingIcon />}
              </button>
            ) : null}
          </div>
          {track ? <MusicPlayer id="music-player" track={track} open={open} onFail={() => setFailed(true)} /> : null}
        </div>
      ) : null}
    </>
  );
}
