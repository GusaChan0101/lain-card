import type { Variants } from "motion/react";

export const ease = [0.22, 1, 0.36, 1] as const;

/** A mola dos botões do cabeçalho do cartão: eles se ajeitam juntos quando um muda de largura. */
export const spring = { type: "spring", stiffness: 420, damping: 38 } as const;

/*
 * Orçamento de movimento do site (a ideia é ser discreto):
 *   deslocamento até 8px, sem giro nem escala, 300 ms na entrada e 150 ms na saída,
 *   atraso de 40 ms entre grupos. O avatar é o único elemento que viaja pela tela.
 * Os rótulos são "hidden", "show" e "exit"; nenhum depende de `custom` (ele não desce aos
 * filhos na entrada), então a ordem desce pela árvore sozinha.
 */

/** A visão inteira: só ordena os grupos. Na saída todos vão juntos. */
export const stage: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.1 } },
  exit: {},
};

/** Um grupo de elementos (identidade, bio, ícones, atividade; cabeçalho e grade). */
export const group: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15, ease: "easeIn" } },
};

/** O mesmo grupo, mas que também ordena os filhos (a grade de projetos). */
export const grid: Variants = {
  hidden: group.hidden,
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease, staggerChildren: 0.03 } },
  exit: group.exit,
};

/** O título dos projetos espera o avatar chegar ao cabeçalho para não passar por cima dele. */
export const late: Variants = {
  hidden: group.hidden,
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease, delay: 0.2 } },
  exit: group.exit,
};
