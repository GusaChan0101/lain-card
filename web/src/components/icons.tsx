import styles from "../styles.module.css";
import type { SVGProps } from "react";

function Glyph(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props} />;
}

function Stroke(props: SVGProps<SVGSVGElement>) {
  return <Glyph fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props} />;
}

/** A marca estática, usada nos cartões de projeto (a animada fica em SocialIcons). */
export function GithubIcon() {
  return (
    <Glyph>
      <path
        fill="currentColor"
        d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
      />
    </Glyph>
  );
}

export function MusicIcon() {
  return (
    <Stroke>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </Stroke>
  );
}

/** O olho do contador de visitantes: o corpo pisca de tempos em tempos (CSS `.eye-body`) e a pupila olha para o lado ao passar o mouse. */
export function EyeIcon() {
  return (
    <Stroke className={styles.eye}>
      <g className={styles["eye-body"]}>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
        <circle className={styles["eye-pupil"]} cx="12" cy="12" r="3" />
      </g>
    </Stroke>
  );
}

export function ClockIcon() {
  return (
    <Stroke>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Stroke>
  );
}

export function ArrowUpRightIcon() {
  return (
    <Stroke>
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </Stroke>
  );
}

export function GlobeIcon() {
  return (
    <Stroke>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </Stroke>
  );
}

export function ChevronLeftIcon() {
  return (
    <Stroke>
      <path d="m15 18-6-6 6-6" />
    </Stroke>
  );
}

export function ChevronRightIcon() {
  return (
    <Stroke>
      <path d="m9 18 6-6-6-6" />
    </Stroke>
  );
}

export function CheckIcon() {
  return (
    <Stroke>
      <path d="M20 6 9 17l-5-5" />
    </Stroke>
  );
}

export function ChevronUpIcon() {
  return (
    <Stroke>
      <path d="m6 15 6-6 6 6" />
    </Stroke>
  );
}

export function PlayIcon() {
  return (
    <Glyph>
      <path fill="currentColor" d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.4-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z" />
    </Glyph>
  );
}

export function PauseIcon() {
  return (
    <Glyph>
      <rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    </Glyph>
  );
}

/**
 * Volta 10 segundos: seta circular anti-horária com o número no centro. O arco fica num grupo
 * (`arc-spin`) que gira ao clicar, com o pivô no centro do círculo; o número fica parado.
 */
export function Back10Icon() {
  return (
    <Stroke>
      <g className={styles["arc-spin"]}>
        <path d="M12 6.5A7 7 0 1 1 5 13.5" />
        <path d="M12 3 9 6.5 12 10" />
      </g>
      <text x="12" y="16" fontSize="7.5" fontWeight="700" textAnchor="middle" stroke="none" fill="currentColor">
        10
      </text>
    </Stroke>
  );
}

/** Avança 10 segundos: o espelho do anterior (o espelho fica dentro do grupo que gira, para o giro não desfazê-lo). */
export function Forward10Icon() {
  return (
    <Stroke>
      <g className={styles["arc-spin"]}>
        <g transform="translate(24 0) scale(-1 1)">
          <path d="M12 6.5A7 7 0 1 1 5 13.5" />
          <path d="M12 3 9 6.5 12 10" />
        </g>
      </g>
      <text x="12" y="16" fontSize="7.5" fontWeight="700" textAnchor="middle" stroke="none" fill="currentColor">
        10
      </text>
    </Stroke>
  );
}

/** As ondas e o X existem sempre; o CSS acende só as do nível atual (`data-level`), com uma transição curta. */
export function VolumeIcon({ level }: { level: "off" | "low" | "high" }) {
  return (
    <Stroke data-level={level}>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
      <path className={styles["vol-part"] + " " + styles["vol-x"]} d="m16 9.5 5 5m0-5-5 5" />
      <path className={styles["vol-part"] + " " + styles["vol-w1"]} d="M15.8 9.3a3.8 3.8 0 0 1 0 5.4" />
      <path className={styles["vol-part"] + " " + styles["vol-w2"]} d="M18.6 6.5a7.8 7.8 0 0 1 0 11" />
    </Stroke>
  );
}

/** O vídeo de fundo rodando; o botão que mostra este ícone o pausa. */
export function VideoPlayingIcon() {
  return (
    <Stroke>
      <rect x="3" y="5" width="18" height="14" rx="3.5" />
      <path d="M10 9.5v5M14 9.5v5" />
    </Stroke>
  );
}

/** O vídeo de fundo parado; o botão que mostra este ícone o retoma. */
export function VideoPausedIcon() {
  return (
    <Stroke>
      <rect x="3" y="5" width="18" height="14" rx="3.5" />
      <path d="M10.5 9.2v5.6l4.5-2.8Z" fill="currentColor" />
    </Stroke>
  );
}
