import styles from "../styles.module.css";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

type AvatarProps = {
  /** Foto atual do Discord; quando falta ou falha, entra a local. */
  src: string | null;
  fallback: string;
  /** Hash da decoração do avatar no Discord. */
  decoration: string | null;
  size: "lg" | "sm";
};

/**
 * O mesmo `layoutId` nas duas visões faz o avatar, com a decoração, voar do cartão de perfil
 * até o cabeçalho dos projetos e voltar.
 */
export function Avatar({ src, fallback, decoration, size }: AvatarProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const shown = src && src !== failed ? src : fallback;
  // O CDN só devolve a versão animada (APNG) com `passthrough=true`.
  const frame = decoration
    ? `https://cdn.discordapp.com/avatar-decoration-presets/${decoration}.png?size=${size === "lg" ? 256 : 96}&passthrough=${reduceMotion ? "false" : "true"}`
    : null;

  return (
    <motion.div layoutId="avatar" className={styles.avatar + " " + styles[`avatar-${size}`]} transition={{ type: "spring", stiffness: 320, damping: 36 }}>
      <img className={styles["avatar-photo"]} src={shown} alt="" width={112} height={112} onError={() => setFailed(shown)} />
      {frame ? <img className={styles["avatar-frame"]} src={frame} alt="" /> : null}
    </motion.div>
  );
}
