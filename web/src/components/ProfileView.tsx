import styles from "../styles.module.css";
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactElement } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { links, profile, type SocialLink } from "../content.ts";
import type { Identity, Presence } from "../lanyard.ts";
import { nameEffect, nameStyleToCss } from "../nameStyle.ts";
import { group } from "../motion.ts";
import { Avatar } from "./Avatar.tsx";
import { useLang } from "../i18n.ts";
import { CheckIcon, ClockIcon } from "./icons.tsx";
import { DiscordGlyph, GithubGlyph, RobloxGlyph, SpotifyGlyph } from "./SocialIcons.tsx";
import { NowPlaying } from "./NowPlaying.tsx";

const glyphs: Record<SocialLink["id"], (props: { play: number }) => ReactElement> = {
  discord: DiscordGlyph,
  github: GithubGlyph,
  spotify: SpotifyGlyph,
  roblox: RobloxGlyph,
};

type CopyState = "ok" | "fail" | null;

/** O botão cresce um pouco, sem balançar; o que se mexe dentro do ícone é com cada glifo (SocialIcons). */
const lift: Variants = {
  rest: { scale: 1, y: 0 },
  hover: { scale: 1.08, y: -1 },
};

const spring = { type: "spring", stiffness: 420, damping: 28 } as const;

function Socials({ username }: { username: string }) {
  const { t, text } = useLang();
  const [copy, setCopy] = useState<CopyState>(null);
  // Quantas vezes cada ícone foi mandado se animar: mouse, teclado e o ciclo automático incrementam.
  const [plays, setPlays] = useState<Record<string, number>>({});
  // O foco só amplia o ícone para quem navega pelo teclado, não depois de um clique.
  const [focused, setFocused] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const play = (id: string) => setPlays((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));

  useEffect(() => {
    if (reduceMotion) return;
    let next = 0;
    // Um ícone por vez, em rodízio e bem devagar, para a fileira ter vida mesmo sem ninguém por perto.
    const loop = window.setInterval(() => {
      const id = links[next % links.length].id;
      next += 1;
      setPlays((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    }, 12000);
    return () => window.clearInterval(loop);
  }, [reduceMotion]);

  const copyValue = async (value: string) => {
    let result: CopyState = "ok";
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      result = "fail";
    }
    setCopy(result);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopy(null), 1800);
  };

  return (
    <>
      <motion.ul className={styles.links} aria-label={t("links")} variants={group}>
        {links.map((link) => {
          const Glyph = glyphs[link.id];
          const copied = link.action === "copy" && copy === "ok";
          const label = text(link.label);
          const tip = copied ? t("copied") : link.action === "copy" && copy === "fail" ? t("copyFailed") : link.tip ? text(link.tip) : label;
          const common = {
            className: styles.link,
            style: { "--brand": link.brand } as CSSProperties,
            "aria-label": label,
            variants: lift,
            initial: false as const,
            animate: focused === link.id ? "hover" : "rest",
            whileHover: "hover",
            whileTap: { scale: 0.88 },
            transition: spring,
            onHoverStart: () => play(link.id),
            onFocus: (event: FocusEvent<HTMLElement>) => {
              if (!event.currentTarget.matches(":focus-visible")) return;
              setFocused(link.id);
              play(link.id);
            },
            onBlur: () => setFocused((current) => (current === link.id ? null : current)),
          };
          const icon = copied ? <CheckIcon /> : <Glyph play={plays[link.id] ?? 0} />;
          return (
            <li key={link.id} data-tip={tip}>
              {link.action === "copy" ? (
                <motion.button
                  type="button"
                  data-state={copy ?? undefined}
                  onClick={() => copyValue(link.id === "discord" ? username : link.value)}
                  {...common}
                >
                  {icon}
                </motion.button>
              ) : (
                <motion.a href={link.value} target="_blank" rel="noreferrer" {...common}>
                  {icon}
                </motion.a>
              )}
            </li>
          );
        })}
      </motion.ul>
      <p className={styles["sr-only"]} aria-live="polite">
        {copy === "ok" ? t("copied") : copy === "fail" ? t("copyFailed") : ""}
      </p>
    </>
  );
}

/** A hora atual, atualizada a cada virada de minuto, para o relógio mudar junto com o dos outros aparelhos. */
function useMinute() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 60_000 - (Date.now() % 60_000) + 30);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}

/** A hora de quem é dono do site, com o nome do fuso (e não só o número) para não ser lida como o cronômetro da atividade. */
function LocalClock() {
  const { lang, locale, text, t } = useLang();
  const now = useMinute();
  const label = text(profile.timeZoneLabel);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: lang === "en",
    timeZone: profile.timeZone,
  }).format(now);
  return (
    <p className={styles.clock}>
      <ClockIcon />
      <span className={styles["sr-only"]}>{t("localTime")}</span>
      <time>{time}</time>
      <span>{label}</span>
    </p>
  );
}

type ProfileViewProps = {
  identity: Identity | null;
  presence: Presence | null;
  ready: boolean;
  /** Verdadeiro quando a pessoa chegou aqui navegando; leva o foco ao título. */
  focusHeading: boolean;
};

export function ProfileView({ identity, presence, ready, focusHeading }: ProfileViewProps) {
  const { text } = useLang();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeading) heading.current?.focus({ preventScroll: true });
  }, [focusHeading]);

  const username = identity?.username ?? profile.handle;
  const name = identity?.displayName ?? profile.name;
  const effect = nameEffect(identity?.nameStyle ?? null);

  return (
    <div className={styles.profile}>
      <div className={styles.identity}>
        <Avatar size="lg" src={identity?.avatar ?? null} fallback={profile.avatar} decoration={identity?.decoration ?? null} />
        <motion.div variants={group}>
          <h1
            className={effect ? styles.name + " " + styles[effect] : styles.name}
            ref={heading}
            tabIndex={-1}
            data-text={name}
            style={nameStyleToCss(identity?.nameStyle ?? null)}
          >
            {name}
          </h1>
          <p className={styles.handle}>@{username}</p>
          <LocalClock />
        </motion.div>
      </div>
      <motion.p className={styles.bio} variants={group}>
        {text(profile.bio)}
      </motion.p>
      <Socials username={username} />
      <motion.div className={styles["now-slot"]} variants={group}>
        <NowPlaying presence={presence} ready={ready} />
      </motion.div>
    </div>
  );
}
