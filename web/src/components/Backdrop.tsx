import styles from "../styles.module.css";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { background } from "../content.ts";

/**
 * Vídeo de fundo, sem som e em laço, numa camada fixa atrás de tudo. Com `background = null` em
 * `content.ts` não renderiza nada. Quem pede menos movimento vê só o pôster (o vídeo nem é baixado),
 * quem aperta o botão de pausa (no `Dock`) deixa o quadro parado, e se o arquivo falhar a camada
 * some e o fundo liso aparece.
 */
export function Backdrop({ paused, held }: { paused: boolean; held: boolean }) {
  const reduceMotion = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    // O atributo `muted` do React nem sempre chega antes do autoplay; garantir pela propriedade.
    element.muted = true;
    element.volume = 0;
    // `held`: a tela de entrada ainda está de pé; o vídeo espera (já carregando) e começa junto com o site.
    if (reduceMotion || paused || held) {
      element.pause();
      return;
    }
    element.play().catch(() => undefined);
  }, [reduceMotion, paused, held]);

  if (!background || failed) return null;

  return (
    <div className={styles.backdrop} aria-hidden="true">
      <video
        ref={video}
        className={styles["backdrop-video"]}
        src={reduceMotion ? undefined : background.video}
        poster={background.poster}
        muted
        loop
        playsInline
        autoPlay={!reduceMotion && !paused && !held}
        preload={reduceMotion || paused ? "none" : "auto"}
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
        onError={() => setFailed(true)}
      />
      <div className={styles["backdrop-veil"]} />
    </div>
  );
}
