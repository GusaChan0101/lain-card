import styles from "../styles.module.css";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useLang } from "../i18n.ts";
import { spring } from "../motion.ts";
import { countVisit } from "../visits.ts";
import { EyeIcon } from "./icons.tsx";

/**
 * O olho com o total de visitantes únicos, junto dos botões do canto de cima do cartão. A visita só é registrada depois
 * do clique na tela de entrada (robôs e pré-carregamento não clicam) e, se o contador não responder,
 * nada aparece: um "0" falso seria pior do que nenhum número.
 */
export function Visits({ entered }: { entered: boolean }) {
  const { t, locale } = useLang();
  const [count, setCount] = useState<number | null>(null);
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    if (!entered) return;
    let alive = true;
    let timer = 0;
    const load = (retry: boolean) => {
      countVisit().then((result) => {
        if (!alive) return;
        if (result.count !== null) setCount(result.count);
        else if (result.retry && retry) timer = window.setTimeout(() => load(false), 4000);
      });
    };
    load(true);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [entered]);

  if (count === null) return null;

  return (
    <motion.p className={styles.visits} data-tip={t("visitors")} layout="position" transition={spring}>
      <EyeIcon />
      <span>{format.format(count)}</span>
      <span className={styles["sr-only"]}>{` ${t("visitors")}`}</span>
    </motion.p>
  );
}
