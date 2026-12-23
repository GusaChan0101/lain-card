import styles from "./styles.module.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { background, music, profile } from "./content.ts";
import { useLanyard } from "./lanyard.ts";
import { useLang } from "./i18n.ts";
import { spring, stage } from "./motion.ts";
import { asBoolean, usePersisted } from "./usePersisted.ts";
import { Backdrop } from "./components/Backdrop.tsx";
import { Cursor } from "./components/Cursor.tsx";
import { Gate } from "./components/Gate.tsx";
import { Visits } from "./components/Visits.tsx";
import { enter } from "./entry.ts";
import { Dock } from "./components/Dock.tsx";
import { ProfileView } from "./components/ProfileView.tsx";
import { ProjectsView } from "./components/ProjectsView.tsx";

type View = "profile" | "projects";


const HASH = "#projetos";
// `#portfolio` era o link do site antigo; continua abrindo os projetos.
const readView = (): View => (window.location.hash === HASH || window.location.hash === "#portfolio" ? "projects" : "profile");

/** Acompanha a altura natural do conteúdo para animar o cartão em vez de deixá-lo pular. */
function useContentHeight() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0].blockSize));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return { ref: setNode, height };
}

export default function App() {
  const [view, setView] = useState<View>(readView);
  // Só leva o foco ao título depois que a pessoa navega; na carga inicial, não.
  const [navigated, setNavigated] = useState(false);
  const { presence, identity, ready } = useLanyard(profile.discordId);
  const { ref, height } = useContentHeight();
  const reduceMotion = useReducedMotion();
  const { lang, setLang, t } = useLang();
  const [backgroundPaused, setBackgroundPaused] = usePersisted("background-paused-v1", false, asBoolean);
  // O site só abre depois do clique na tela de entrada: é o gesto que libera a música e o vídeo.
  const [entered, setEntered] = useState(false);
  // O vídeo só começa quando a tela de entrada já saiu: começar junto com o fade deixa o clique engasgar.
  const [released, setReleased] = useState(false);
  const release = useCallback(() => setReleased(true), []);

  // Efeitos colaterais (histórico do navegador) ficam fora dos atualizadores de estado,
  // que o StrictMode executa duas vezes em desenvolvimento.
  const current = useRef(view);
  const cardRef = useRef<HTMLElement>(null);

  const show = useCallback((next: View) => {
    if (current.current === next) return false;
    setView(next);
    current.current = next;
    return true;
  }, []);

  const go = useCallback(
    (next: View) => {
      if (!show(next)) return;
      window.history.pushState(null, "", next === "projects" ? HASH : window.location.pathname + window.location.search);
      setNavigated(true);
    },
    [show],
  );

  useEffect(() => {
    const onPop = () => {
      show(readView());
      setNavigated(true);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") go("profile");
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, show]);

  useEffect(() => {
    document.title = view === "projects" ? `${t("projects")} | ${profile.siteTitle}` : profile.siteTitle;
  }, [view, t]);

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop paused={backgroundPaused} held={!released} />
      <main className={styles.stage} data-dock={music || background ? "" : undefined} data-entered={entered ? "" : undefined} inert={!entered}>
        <div className={styles.deck}>
          <section ref={cardRef} className={styles.card} data-view={view} aria-label={t("cardLabel")}>
            <div className={styles.actions}>
              <Visits entered={entered} />
              <motion.button
                type="button"
                className={styles.pill + " " + styles.lang}
                layout
                transition={spring}
                aria-label={t("switchLanguage")}
                onClick={() => setLang(lang === "pt" ? "en" : "pt")}
              >
                {t("otherLanguage")}
              </motion.button>
              <motion.button
                type="button"
                className={styles.pill}
                layout
                transition={spring}
                onClick={() => go(view === "profile" ? "projects" : "profile")}
              >
                <motion.span layout="position" key={`${view}-${lang}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                  {view === "profile" ? t("projects") : t("profile")}
                </motion.span>
              </motion.button>
            </div>
            <motion.div
              className={styles["card-clip"]}
              initial={false}
              animate={{ height: height ?? "auto" }}
              transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 32 }}
            >
              <div ref={ref} className={styles["card-measure"]}>
                <AnimatePresence mode="popLayout">
                  <motion.div key={view} className={styles.view} variants={stage} initial="hidden" animate={entered ? "show" : "hidden"} exit="exit">
                    {view === "profile" ? (
                      <ProfileView identity={identity} presence={presence} ready={ready} focusHeading={navigated} />
                    ) : (
                      <ProjectsView identity={identity} focusHeading={navigated} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </section>
          <Dock cardRef={cardRef} backgroundPaused={backgroundPaused} onToggleBackground={() => setBackgroundPaused(!backgroundPaused)} />
        </div>
      </main>
      <Gate
        entered={entered}
        onEnter={() => {
          enter();
          setEntered(true);
        }}
        onGone={release}
      />
      <Cursor />
    </MotionConfig>
  );
}
