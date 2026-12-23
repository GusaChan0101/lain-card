import styles from "../styles.module.css";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { profile, projects, technologies, type CodeSample, type Project } from "../content.ts";
import { highlight, take } from "../highlight.ts";
import type { Identity } from "../lanyard.ts";
import { group, grid, late } from "../motion.ts";
import { useLang } from "../i18n.ts";
import { Avatar } from "./Avatar.tsx";
import { ArrowUpRightIcon, GithubIcon, GlobeIcon } from "./icons.tsx";

/** Guarda onde o mouse está dentro do cartão; a borda brilhante usa isso para acender perto dele. */
function follow(event: PointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
}

const isCode = (project: Project) => new URL(project.href).hostname === "github.com";

/** Quantos caracteres do trecho já foram "digitados"; zera pouco depois de o mouse sair. */
function useTyped(length: number, active: boolean, instant: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) {
      const reset = window.setTimeout(() => setCount(0), 260);
      return () => window.clearTimeout(reset);
    }
    if (instant) {
      const all = window.setTimeout(() => setCount(length), 0);
      return () => window.clearTimeout(all);
    }
    let typed = 0;
    // Uma pausa curta antes de começar; depois, um caractere por vez.
    let timer = window.setTimeout(function next() {
      typed += 1;
      setCount(typed);
      if (typed < length) timer = window.setTimeout(next, 16);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [length, active, instant]);
  return count;
}

/** As linhas de código aparecem direto no fundo da capa, sem janela nem moldura. */
function CodeLines({ sample, active }: { sample: CodeSample; active: boolean }) {
  const reduceMotion = useReducedMotion();
  const tokens = useMemo(() => highlight(sample.text, sample.lang), [sample]);
  const count = useTyped(sample.text.length, active, Boolean(reduceMotion));
  const typing = count < sample.text.length;
  return (
    <pre className={styles["cover-code"]} aria-hidden="true">
      <code>
        {take(tokens, count).map((token, index) => (
          <span key={index} className={styles[`tok-${token.kind}`]}>
            {token.text}
          </span>
        ))}
        {active && typing ? <span className={styles.caret} /> : null}
      </code>
    </pre>
  );
}

/**
 * A capa é a foto do projeto, quando há. Sem foto, nasce da cor do projeto com a marca da
 * tecnologia principal ao fundo. Nos projetos de código, com o mouse em cima a marca vai para o
 * lado e o código aparece sendo digitado no próprio fundo.
 */
function Cover({ project, typing, username }: { project: Project; typing: boolean; username: string }) {
  const { t } = useLang();
  const mark = technologies[project.mark ?? project.stack[0]];
  return (
    <div className={project.cover ? styles.cover + " " + styles["has-photo"] : styles.cover} aria-hidden="true">
      {project.cover ? (
        <img className={styles["cover-photo"]} src={project.cover} alt="" width={480} height={252} decoding="async" />
      ) : mark ? (
        <img className={mark.mono ? styles["cover-mark"] + " " + styles["is-mono"] : styles["cover-mark"]} src={mark.logo} alt="" width={96} height={96} />
      ) : null}
      {project.code && isCode(project) ? <CodeLines sample={project.code} active={typing} /> : null}
      {!project.cover && <span className={styles.signature}>@{username}</span>}
      <span className={styles["project-kind"]}>{isCode(project) ? <GithubIcon /> : <GlobeIcon />}</span>
      {project.inProgress ? <span className={styles.badge}>{t("inProgress")}</span> : null}
    </div>
  );
}

function Tile({ project, username }: { project: Project; username: string }) {
  const { t, text } = useLang();
  const [typing, setTyping] = useState(false);
  const action = isCode(project) ? t("viewCode") : t("openSite");
  const role = text(project.role);
  const summary = text(project.summary);
  // O código só aparece em projeto de código (link do GitHub); em site, a capa só dá um leve zoom.
  const types = Boolean(project.code) && isCode(project);
  return (
    <motion.li
      className={styles.project}
      data-typing={typing ? "" : undefined}
      style={{ "--accent": project.accent } as CSSProperties}
      variants={group}
      onPointerEnter={() => types && setTyping(true)}
      onPointerLeave={() => setTyping(false)}
      onPointerMove={follow}
      onFocus={(event: FocusEvent<HTMLElement>) => types && event.target.matches(":focus-visible") && setTyping(true)}
      onBlur={() => setTyping(false)}
    >
      <Cover project={project} typing={typing} username={username} />
      <div className={styles["project-body"]}>
        <div className={styles["project-top"]}>
          <div className={styles["project-id"]}>
            <a
              className={styles["project-link"]}
              href={project.href}
              target="_blank"
              rel="noreferrer"
              aria-label={`${project.title}, ${role}, ${project.year}${project.inProgress ? `, ${t("inProgress").toLowerCase()}` : ""}. ${summary} ${t("technologies")}: ${project.stack.join(", ")}. ${action}.`}
            >
              {project.title}
            </a>
            <span className={styles["project-role"]}>
              {role}, {project.year}
            </span>
          </div>
          <span className={styles["project-arrow"]} title={action} aria-hidden="true">
            <ArrowUpRightIcon />
          </span>
        </div>
        <p className={styles["project-summary"]}>{summary}</p>
        <ul className={styles.stack} aria-label={t("technologies")}>
          {project.stack.map((name) => {
            const tech = technologies[name];
            return (
              <li key={name} className={styles.tech} data-tip={name}>
                {tech ? (
                  <img
                    className={tech.mono ? styles["tech-logo"] + " " + styles["is-mono"] : styles["tech-logo"]}
                    style={{ "--zoom": tech.zoom ?? 1 } as CSSProperties}
                    src={tech.logo}
                    alt={name}
                    width={22}
                    height={22}
                  />
                ) : (
                  <span>{name}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </motion.li>
  );
}

type ProjectsViewProps = {
  identity: Identity | null;
  /** Verdadeiro quando a pessoa chegou aqui navegando; leva o foco ao título. */
  focusHeading: boolean;
};

export function ProjectsView({ identity, focusHeading }: ProjectsViewProps) {
  const { t } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeading) heading.current?.focus({ preventScroll: true });
  }, [focusHeading]);

  return (
    <div className={styles.projects}>
      <div className={styles["projects-head"]}>
        <Avatar size="sm" src={identity?.avatar ?? null} fallback={profile.avatar} decoration={identity?.decoration ?? null} />
        <motion.h2 className={styles["projects-title"]} ref={heading} tabIndex={-1} variants={late}>
          {t("projects")}
        </motion.h2>
        <motion.span className={styles["projects-count"]} variants={late}>
          {projects.length}
        </motion.span>
      </div>
      <motion.ul className={styles["project-grid"]} variants={grid}>
        {projects.map((project) => (
          <Tile key={project.id} project={project} username={identity?.username ?? profile.handle} />
        ))}
      </motion.ul>
    </div>
  );
}
