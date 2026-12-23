import styles from "../styles.module.css";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { music } from "../content.ts";
import { useLang } from "../i18n.ts";
import { lineAt, parseLrc } from "../lrc.ts";
import { onEnter } from "../entry.ts";
import { ease } from "../motion.ts";
import { asBoolean, asUnit, usePersisted } from "../usePersisted.ts";
import { Back10Icon, Forward10Icon, PauseIcon, PlayIcon, VolumeIcon } from "./icons.tsx";

type Track = NonNullable<typeof music>;

/** Cada linha da letra entra e sai desfocando: nada se desloca, só o foco e a opacidade mudam. */
const blur = "blur(8px)";
const lineMotion: Variants = {
  hidden: { opacity: 0, filter: blur },
  show: { opacity: 1, filter: "blur(0px)", transition: { duration: 0.32, ease } },
  exit: { opacity: 0, filter: blur, transition: { duration: 0.2, ease: "easeIn" } },
};
/** Com "menos movimento" a linha só troca, sem desfoque nem esmaecer. */
const lineStill: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.01 } },
  exit: { opacity: 0, transition: { duration: 0.01 } },
};

/** Depois da última linha, a letra sai de cena em vez de ficar parada até o fim da faixa. */
const LAST_LINE_HOLD = 10;
const SKIP = 10;

function format(seconds: number) {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** O iOS ignora `audio.volume` (só o botão do aparelho muda o volume); nele o controle some e fica o mudo. */
function volumeIsAdjustable() {
  const probe = new Audio();
  probe.volume = 0.5;
  return probe.volume === 0.5;
}

type MusicPlayerProps = {
  track: Track;
  open: boolean;
  onFail: () => void;
  id: string;
};

/**
 * O `<audio>` mora aqui e este componente fica montado o tempo todo (escondê-lo só recolhe a
 * aparência), então a música continua tocando com o cartão fechado e ao trocar de visão.
 * A interface lê o estado dos eventos do próprio elemento, e não de suposições.
 */
export function MusicPlayer({ track, open, onFail, id }: MusicPlayerProps) {
  const { t } = useLang();
  const reduceMotion = useReducedMotion();
  const audio = useRef<HTMLAudioElement>(null);
  const lines = useMemo(() => (track.lyrics ? parseLrc(track.lyrics) : []), [track.lyrics]);
  const [adjustable] = useState(volumeIsAdjustable);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [line, setLine] = useState(-1);
  const [volume, setVolume] = usePersisted("player-volume-v1", 0.7, asUnit);
  const [muted, setMuted] = usePersisted("player-muted-v1", false, asBoolean);
  // Cada clique em ±10 s remonta o ícone (a chave muda) e o arco gira de novo.
  const [spins, setSpins] = useState({ back: 0, forward: 0 });

  /** Lê a posição do áudio: a letra muda na hora (por índice) e o relógio, a cada quarto de segundo. */
  const read = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    const now = element.currentTime;
    const index = lineAt(lines, now);
    const stale = index >= 0 && index === lines.length - 1 && now - lines[index].time > LAST_LINE_HOLD;
    setLine(stale ? -1 : index);
    setTime(Math.floor(now * 4) / 4);
  }, [lines]);

  // Enquanto toca, confere a letra a cada quadro: o `timeupdate` chega a cada ~250 ms, grosso demais
  // para linhas que duram um segundo.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const loop = () => {
      read();
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(frame);
  }, [playing, read]);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    element.volume = volume;
    element.muted = muted;
  }, [volume, muted]);

  // O clique na tela de entrada é o gesto que libera o som: a música começa aí, de forma síncrona.
  useEffect(
    () =>
      onEnter(() => {
        audio.current?.play().catch(() => undefined);
      }),
    [],
  );

  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) element.play().catch(() => undefined);
    else element.pause();
  };

  const skip = (seconds: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = Math.min(Math.max(0, element.currentTime + seconds), element.duration || Infinity);
    setSpins((previous) => (seconds < 0 ? { ...previous, back: previous.back + 1 } : { ...previous, forward: previous.forward + 1 }));
    read();
  };

  const seek = (seconds: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = seconds;
    read();
  };

  const current = line >= 0 ? lines[line].text : "";
  const shown = current || "♪";
  const variants = reduceMotion ? lineStill : lineMotion;
  const progress = duration > 0 ? (time / duration) * 100 : 0;
  const level = muted || volume === 0 ? "off" : volume < 0.5 ? "low" : "high";

  return (
    <>
      <audio
        ref={audio}
        src={track.src}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          read();
        }}
        onEnded={() => {
          const element = audio.current;
          if (element) element.currentTime = 0;
          setPlaying(false);
          setLine(-1);
          setTime(0);
        }}
        onSeeked={read}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onDurationChange={(event) => setDuration(event.currentTarget.duration)}
        onError={onFail}
      />
      <div className={styles["player-wrap"]} data-open={open ? "true" : "false"}>
        <div className={styles["player-clip"]}>
          <div id={id} className={styles["player-stack"]} inert={!open}>
            <section className={styles.player} aria-label={t("playerLabel")}>
              {track.cover ? <img className={styles["player-cover"]} src={track.cover} alt="" width={64} height={64} /> : null}
              <div className={styles["player-body"]}>
                <p className={styles["player-title"]}>{track.title}</p>

                <div className={styles["player-row"]}>
                  <div className={styles.transport}>
                    <button
                      type="button"
                      className={styles.control}
                      data-spin={spins.back > 0 ? "back" : undefined}
                      aria-label={t("back10")}
                      onClick={() => skip(-SKIP)}
                    >
                      <Back10Icon key={spins.back} />
                    </button>
                    <button
                      type="button"
                      className={styles.control + " " + styles["control-main"]}
                      data-playing={playing ? "" : undefined}
                      aria-label={playing ? t("pause") : t("play")}
                      onClick={toggle}
                    >
                      <span className={styles.swap + " " + styles["swap-play"]}>
                        <PlayIcon />
                      </span>
                      <span className={styles.swap + " " + styles["swap-pause"]}>
                        <PauseIcon />
                      </span>
                    </button>
                    <button
                      type="button"
                      className={styles.control}
                      data-spin={spins.forward > 0 ? "forward" : undefined}
                      aria-label={t("forward10")}
                      onClick={() => skip(SKIP)}
                    >
                      <Forward10Icon key={spins.forward} />
                    </button>
                  </div>

                  <div className={styles.volume}>
                    <button
                      type="button"
                      className={styles.control}
                      aria-label={muted ? t("unmute") : t("mute")}
                      onClick={() => setMuted(!muted)}
                    >
                      <VolumeIcon level={level} />
                    </button>
                    {adjustable ? (
                      <input
                        type="range"
                        className={styles.range + " " + styles["range-volume"]}
                        min={0}
                        max={1}
                        step={0.05}
                        value={muted ? 0 : volume}
                        aria-label={t("volume")}
                        aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}%`}
                        style={{ "--p": `${(muted ? 0 : volume) * 100}%` } as CSSProperties}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          setVolume(next);
                          setMuted(next === 0);
                        }}
                      />
                    ) : null}
                  </div>
                </div>

                <div className={styles.seek}>
                  <span className={styles.stamp}>{format(time)}</span>
                  <input
                    type="range"
                    className={styles.range}
                    min={0}
                    max={duration || 0}
                    // 1 s por toque de seta: com 0,1 s atravessar a faixa pelo teclado levaria ~1.600 toques.
                    step={1}
                    value={Math.min(time, duration || 0)}
                    disabled={duration === 0}
                    aria-label={t("seek")}
                    aria-valuetext={`${format(time)} ${t("of")} ${format(duration)}`}
                    style={{ "--p": `${progress}%` } as CSSProperties}
                    onChange={(event) => seek(Number(event.target.value))}
                  />
                  <span className={styles.stamp}>{format(duration)}</span>
                </div>
              </div>
            </section>

            {/* A letra fica fora do cartão, pequena, logo abaixo dele. */}
            {lines.length > 0 ? (
              <div className={styles.lyric} role="group" aria-label={t("lyrics")}>
                <AnimatePresence initial={false}>
                  <motion.p
                    key={line >= 0 && current ? line : "idle"}
                    className={styles["lyric-line"]}
                    data-idle={current ? undefined : ""}
                    variants={variants}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                  >
                    {shown}
                  </motion.p>
                </AnimatePresence>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
