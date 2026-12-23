import styles from "../styles.module.css";
import { useEffect, useRef, useState } from "react";
import { useLang } from "../i18n.ts";

type GateProps = {
  entered: boolean;
  onEnter: () => void;
  /** A tela de entrada já saiu da árvore: o que esperava por ela (o vídeo de fundo) pode começar. */
  onGone: () => void;
};

/**
 * A tela de entrada: o site fica escondido atrás de um desfoque com três pontinhos, e o clique
 * (ou Enter/Espaço) abre tudo. Ela existe por causa do navegador, que só libera som e vídeo depois de
 * um gesto da pessoa; o clique é esse gesto. Ao entrar, o desfoque se dissolve e a tela sai da árvore.
 */
export function Gate({ entered, onEnter, onGone }: GateProps) {
  const { t } = useLang();
  const [gone, setGone] = useState(false);
  // O foco é dado por script ao abrir a página; o contorno só aparece depois que a pessoa usa o teclado.
  const [keys, setKeys] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
    const onKey = () => setKeys(true);
    window.addEventListener("keydown", onKey, { once: true });
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Depois que a saída termina a tela some; o prazo garante isso mesmo se a transição não disparar.
  useEffect(() => {
    if (!entered) return;
    const timer = window.setTimeout(() => setGone(true), 1000);
    return () => window.clearTimeout(timer);
  }, [entered]);

  useEffect(() => {
    if (gone) onGone();
  }, [gone, onGone]);

  if (gone) return null;

  return (
    <div
      className={styles.gate}
      data-leaving={entered ? "" : undefined}
      data-keys={keys ? "" : undefined}
      inert={entered}
      onTransitionEnd={(event) => {
        if (entered && event.target === event.currentTarget && event.propertyName === "opacity") setGone(true);
      }}
    >
      <button ref={button} type="button" className={styles["gate-button"]} onClick={onEnter}>
        <span className={styles["gate-dots"]} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {/* O texto visível é também o nome do botão para leitores de tela. */}
        <span className={styles["gate-hint"]}>{t("enter")}</span>
      </button>
    </div>
  );
}
