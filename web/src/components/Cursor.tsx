import styles from "../styles.module.css";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { startCursor } from "../cursor.ts";

/** Só vale com mouse de verdade: em telas de toque não há ponteiro para acompanhar. */
const supported = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches && !window.matchMedia("(forced-colors: active)").matches;

/**
 * O cursor personalizado (ver `cursor.ts`). Fica desligado com "menos movimento", em telas de toque e
 * em modo de alto contraste: nesses casos o cursor do navegador continua como sempre foi.
 */
export function Cursor() {
  const reduceMotion = useReducedMotion();
  const [enabled] = useState(supported);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!enabled || reduceMotion || !element) return;
    return startCursor(element);
  }, [enabled, reduceMotion]);

  if (!enabled || reduceMotion) return null;
  return <canvas ref={canvas} className={styles.cursor} aria-hidden="true" />;
}
