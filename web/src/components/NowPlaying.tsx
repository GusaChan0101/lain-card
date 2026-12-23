import styles from "../styles.module.css";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import type { Activity, Entry, Presence, Spotify } from "../lanyard.ts";
import { ease } from "../motion.ts";
import { useLang, type UiKey } from "../i18n.ts";
import { ChevronLeftIcon, ChevronRightIcon, MusicIcon } from "./icons.tsx";

/** Relógio local: a presença só chega quando algo muda, então a barra anda sozinha. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active]);
  return now;
}

function clock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** O tipo de atividade do Discord vira a chave do texto que o descreve. */
const activityVerb: Record<number, UiKey> = {
  0: "playing",
  1: "live",
  2: "listening",
  3: "watching",
  5: "competing",
};

/**
 * Troca de atividade: o item atual sai deslizando um pouco e o novo entra do outro lado, só isso.
 * O `custom` (a direção) chega ao filho direto do AnimatePresence, que é quem se move.
 */
const swap: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: 10 * direction }),
  center: { opacity: 1, x: 0, transition: { duration: 0.25, ease } },
  exit: (direction: number) => ({ opacity: 0, x: -10 * direction, transition: { duration: 0.12, ease: "easeIn" } }),
};

const digit: Variants = {
  enter: (direction: number) => ({ opacity: 0, y: 6 * direction }),
  center: { opacity: 1, y: 0, transition: { duration: 0.2, ease } },
  exit: (direction: number) => ({ opacity: 0, y: -6 * direction, transition: { duration: 0.1 } }),
};

const iconCache = new Map<string, string | null>();

/** Quando a atividade não traz imagem, usa o ícone oficial do aplicativo no Discord. */
function useAppIcon(appId: string | null, enabled: boolean) {
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!enabled || !appId || iconCache.has(appId)) return;
    let alive = true;
    fetch(`https://discord.com/api/v10/applications/${appId}/rpc`)
      .then(async (response) => {
        const body = response.ok ? ((await response.json()) as { icon?: string | null }) : null;
        const icon = body?.icon;
        return icon ? `https://cdn.discordapp.com/app-icons/${appId}/${icon}.png?size=128` : null;
      })
      .catch(() => null)
      .then((url) => {
        iconCache.set(appId, url);
        if (alive) refresh((count) => count + 1);
      });
    return () => {
      alive = false;
    };
  }, [appId, enabled]);
  return appId ? (iconCache.get(appId) ?? null) : null;
}

/** O quadrado de arte mantém o espaço mesmo se a imagem falhar, para o cartão não pular. */
function Art({ src, badge }: { src: string; badge?: string | null }) {
  const [failed, setFailed] = useState<string[]>([]);
  const fail = (url: string) => setFailed((current) => [...current, url]);
  return (
    <span className={styles.art}>
      {failed.includes(src) ? null : <img className={styles["art-main"]} src={src} alt="" onError={() => fail(src)} />}
      {badge && !failed.includes(badge) ? <img className={styles["art-badge"]} src={badge} alt="" onError={() => fail(badge)} /> : null}
    </span>
  );
}

function Listening({ spotify, now }: { spotify: Spotify; now: number }) {
  const { t } = useLang();
  const length = spotify.end - spotify.start;
  const played = Math.min(length, Math.max(0, now - spotify.start));
  const percent = (played / length) * 100;

  return (
    <div className={spotify.art ? styles["now-body"] + " " + styles["has-art"] : styles["now-body"]}>
      {spotify.art ? <Art src={spotify.art} /> : null}
      <div className={styles["now-text"]}>
        <p className={styles["now-label"]}>
          <MusicIcon />
          {t("listeningNow")}
        </p>
        <p className={styles["now-title"]}>
          <a href={`https://open.spotify.com/track/${spotify.trackId}`} target="_blank" rel="noreferrer">
            {spotify.song}
          </a>
          {spotify.artist ? (
            <>
              {" "}
              <span className={styles["now-sub"]}>{spotify.artist}</span>
            </>
          ) : null}
        </p>
        <div className={styles["bar-row"]}>
          <span>{clock(played)}</span>
          <div
            className={styles.bar}
            role="progressbar"
            aria-label={t("trackProgress")}
            aria-valuemin={0}
            aria-valuemax={Math.round(length / 1000)}
            aria-valuenow={Math.round(played / 1000)}
            aria-valuetext={`${clock(played)} ${t("of")} ${clock(length)}`}
          >
            <span className={styles["bar-fill"]} style={{ width: `${percent}%` }} />
            <span className={styles["bar-thumb"]} style={{ left: `${percent}%` }} />
          </div>
          <span>{clock(length)}</span>
        </div>
      </div>
    </div>
  );
}

function Doing({ activity, now }: { activity: Activity; now: number }) {
  const { t } = useLang();
  const icon = useAppIcon(activity.appId, activity.art === null);
  const art = activity.art ?? icon;
  const detail = [activity.details, activity.state].filter(Boolean).join(", ");

  return (
    <div className={art ? styles["now-body"] + " " + styles["has-art"] : styles["now-body"]}>
      {art ? <Art src={art} badge={activity.badge} /> : null}
      <div className={styles["now-text"]}>
        <p className={styles["now-label"]}>
          {t(activityVerb[activity.type] ?? "activity")}
          {activity.start ? <span className={styles["now-elapsed"]}>{clock(now - activity.start)}</span> : null}
        </p>
        <p className={styles["now-title"]}>
          {activity.name}
        </p>
        {detail ? (
          <p className={styles["now-sub"] + " " + styles["now-detail"]}>
            {detail}
          </p>
        ) : null}
      </div>
    </div>
  );
}

type PagerProps = {
  index: number;
  count: number;
  direction: number;
  onStep: (step: 1 | -1) => void;
  onFocusChange: (focused: boolean) => void;
};

function Pager({ index, count, direction, onStep, onFocusChange }: PagerProps) {
  const { t } = useLang();
  return (
    <div
      className={styles.pager}
      role="group"
      aria-label={t("activities")}
      onFocusCapture={() => onFocusChange(true)}
      onBlurCapture={() => onFocusChange(false)}
    >
      <button type="button" className={styles["pager-button"]} aria-label={t("previousActivity")} onClick={() => onStep(-1)}>
        <ChevronLeftIcon />
      </button>
      <span className={styles["pager-count"]} aria-live="polite" aria-atomic="true">
        <span className={styles["sr-only"]}>
          {t("activity")} {index + 1} {t("of")} {count}
        </span>
        <span className={styles["pager-digits"]} aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.span key={index} custom={direction} variants={digit} initial="enter" animate="center" exit="exit">
              {index + 1}
            </motion.span>
          </AnimatePresence>
          /{count}
        </span>
      </span>
      <button type="button" className={styles["pager-button"]} aria-label={t("nextActivity")} onClick={() => onStep(1)}>
        <ChevronRightIcon />
      </button>
    </div>
  );
}

function Item({ entry, now }: { entry: Entry; now: number }) {
  return entry.kind === "spotify" ? (
    <Listening spotify={entry.spotify} now={now} />
  ) : (
    <Doing activity={entry.activity} now={now} />
  );
}

type NowPlayingProps = {
  presence: Presence | null;
  ready: boolean;
};

/**
 * Mostra uma atividade por vez; com mais de uma, setas passam entre elas. A seleção é guardada pela
 * chave da atividade, não pela posição, para sobreviver quando outra começa ou termina. Se a escolhida
 * some, volta para a primeira. Mantém sempre a mesma altura para o cartão não pular.
 */
export function NowPlaying({ presence, ready }: NowPlayingProps) {
  const { t } = useLang();
  const entries = presence?.entries ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const nowRef = useRef<HTMLDivElement>(null);
  const pagerHadFocus = useRef(false);

  const found = entries.findIndex((entry) => entry.key === selected);
  // A escolhida saiu: esquece a chave, senão ela voltaria sozinha quando a atividade recomeçasse.
  if (found === -1 && selected !== null) setSelected(null);
  const index = found === -1 ? 0 : found;
  const entry = entries[index];

  const now = useNow(Boolean(entry && (entry.kind === "spotify" || entry.activity.start)));

  // Se o seletor sumir com o foco nele, o foco vai para o bloco em vez de cair no início da página.
  const paged = entries.length > 1;
  useEffect(() => {
    if (!paged && pagerHadFocus.current) {
      pagerHadFocus.current = false;
      nowRef.current?.focus({ preventScroll: true });
    }
  }, [paged]);

  const step = (by: 1 | -1) => {
    setDirection(by);
    setSelected(entries[(index + by + entries.length) % entries.length].key);
  };

  let content = null;
  if (entry) {
    content = (
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.div key={entry.key} custom={direction} variants={swap} initial="enter" animate="center" exit="exit">
          <Item entry={entry} now={now} />
        </motion.div>
      </AnimatePresence>
    );
  } else if (presence) {
    content = <p className={styles["now-label"]}>{t(presence.status)}</p>;
  } else if (ready) {
    content = <p className={styles["now-label"]}>{t("presenceUnavailable")}</p>;
  }

  return (
    <div className={styles.now} ref={nowRef} tabIndex={-1} data-paged={paged ? "" : undefined}>
      {paged ? (
        <Pager
          index={index}
          count={entries.length}
          direction={direction}
          onStep={step}
          onFocusChange={(focused) => {
            pagerHadFocus.current = focused;
          }}
        />
      ) : null}
      <div className={styles["now-stage"]}>{content}</div>
    </div>
  );
}
