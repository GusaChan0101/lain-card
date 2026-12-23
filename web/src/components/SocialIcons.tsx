import { useEffect, useId, useRef } from "react";
import { stagger, useAnimate } from "motion/react";

/**
 * Ícones das redes com partes que se mexem. Cada um recebe `play`, um contador que o pai
 * incrementa quando o ícone deve se animar (mouse, teclado ou o ciclo automático).
 * A animação sempre termina antes de outra começar, então não há saltos no meio do movimento.
 */
type GlyphProps = { play: number };

type Animate = ReturnType<typeof useAnimate<SVGSVGElement>>[1];

function useGlyph(play: number, sequence: (animate: Animate, svg: SVGSVGElement) => unknown) {
  const [scope, animate] = useAnimate<SVGSVGElement>();
  const busy = useRef(false);
  const seen = useRef(play);

  useEffect(() => {
    if (play === seen.current) return;
    seen.current = play;
    if (busy.current || !scope.current) return;
    busy.current = true;
    Promise.resolve(sequence(animate, scope.current))
      .catch(() => undefined)
      .finally(() => {
        busy.current = false;
      });
  });

  return scope;
}

const base = { viewBox: "0 0 24 24", "aria-hidden": true, focusable: false } as const;

/** O logo dá uma volta completa, com um pequeno impulso de escala. */
export function DiscordGlyph({ play }: GlyphProps) {
  const scope = useGlyph(play, (animate, svg) =>
    animate(svg, { rotate: [0, 360], scale: [1, 1.1, 1] }, { duration: 0.7, ease: [0.65, 0, 0.35, 1] }),
  );
  return (
    <svg ref={scope} {...base}>
      <path
        fill="currentColor"
        d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
      />
    </svg>
  );
}

const SPOTIFY_ARCS = [
  // De baixo para cima, a ordem em que reaparecem.
  { d: "M5.8 15.5C10 14.4 14.1 14.8 17.3 16.8", width: 1.8 },
  { d: "M5.1 11.6C9.3 10.2 14.5 10.7 18.7 13.1", width: 1.9 },
  { d: "M4.5 8.4C8.7 6.9 15 7.2 19.3 10.2", width: 2 },
];

/** As três barras somem e voltam uma a uma, de baixo para cima, como um som subindo. */
export function SpotifyGlyph({ play }: GlyphProps) {
  const id = `spotify-${useId().replaceAll(":", "")}`;
  const scope = useGlyph(play, (animate) =>
    animate(".arc", { strokeDashoffset: [0, 1.05, 1.05, 0] }, { duration: 0.7, times: [0, 0.18, 0.34, 1], delay: stagger(0.14), ease: "easeOut" }),
  );
  return (
    <svg ref={scope} {...base}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          {SPOTIFY_ARCS.map((arc) => (
            <path
              key={arc.d}
              className="arc"
              d={arc.d}
              pathLength={1}
              strokeDasharray="1 2"
              strokeDashoffset={0}
              fill="none"
              stroke="#000"
              strokeWidth={arc.width}
              strokeLinecap="round"
            />
          ))}
        </mask>
      </defs>
      <circle cx="12" cy="12" r="12" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}

const GITHUB_MARK =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

/** O contorno do rabo do Octocat, extraído da própria marca (o recorte no canto inferior esquerdo). */
const GITHUB_TAIL =
  "M9.01 21.065C5.672 21.789 4.968 19.455 4.968 19.455C4.422 18.07 3.633 17.7 3.633 17.7C2.546 16.956 3.717 16.971 3.717 16.971C4.922 17.055 5.555 18.207 5.555 18.207C6.625 20.042 8.364 19.512 9.05 19.205Z";

/**
 * O mesmo rabo com uma extensão para dentro do corpo (que já é vazado). O recorte que balança leva
 * essa extensão junto, e assim a raiz do rabo nunca abre uma emenda quando ele gira.
 */
const GITHUB_TAIL_CUT =
  "M9.01 21.065C5.672 21.789 4.968 19.455 4.968 19.455C4.422 18.07 3.633 17.7 3.633 17.7C2.546 16.956 3.717 16.971 3.717 16.971C4.922 17.055 5.555 18.207 5.555 18.207C6.625 20.042 8.364 19.512 9.05 19.205L11 19.205L11 21.065Z";

/**
 * O ponto onde o rabo se prende ao corpo, (9.1, 20.1), como porcentagem da caixa do recorte. O
 * Motion troca para `transform-box: fill-box` ao animar; um pivô em pixels seria lido dentro da
 * caixa do elemento e giraria em torno de um ponto errado.
 */
const TAIL_PIVOT = "75.7% 73.9%";

/**
 * A marca oficial, mas com o rabo como recorte móvel: o rabo original é preenchido (um pouco maior
 * que ele) e um recorte com o formato exato, que balança, é feito por máscara. Parado, o resultado
 * é idêntico ao original, inclusive nas bordas.
 */
export function GithubGlyph({ play }: GlyphProps) {
  const id = `github-${useId().replaceAll(":", "")}`;
  const scope = useGlyph(play, (animate) =>
    animate(".tail", { rotate: [0, -16, 12, -8, 4, 0] }, { duration: 0.9, ease: "easeInOut" }),
  );
  return (
    <svg ref={scope} {...base}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          <g className="tail" style={{ transformBox: "fill-box", transformOrigin: TAIL_PIVOT }}>
            <path d={GITHUB_TAIL_CUT} fill="#000" />
          </g>
        </mask>
      </defs>
      <g mask={`url(#${id})`} fill="currentColor">
        <path d={GITHUB_MARK} />
        <path d={GITHUB_TAIL} stroke="currentColor" strokeWidth="0.2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

const ROBLOX_OUTER = "M18.926 24 0 18.892 5.075 0 24 5.108Z";
const ROBLOX_HOLE = "M15.348 10.03l-5.282-1.453-1.414 5.273 5.282 1.452z";

/** O quadrado dá um quarto de volta suave enquanto o furo do meio fica parado, como uma janela. */
export function RobloxGlyph({ play }: GlyphProps) {
  const id = `roblox-${useId().replaceAll(":", "")}`;
  const scope = useGlyph(play, async (animate, svg) => {
    await Promise.all([
      animate(svg, { rotate: [0, 90] }, { duration: 0.5, ease: [0.65, 0, 0.35, 1] }),
      animate(".hole", { rotate: [0, -90] }, { duration: 0.5, ease: [0.65, 0, 0.35, 1] }),
    ]);
    // Um quadrado girado em 90° é igual ao original: volta a zero sem ninguém ver.
    await Promise.all([animate(svg, { rotate: 0 }, { duration: 0 }), animate(".hole", { rotate: 0 }, { duration: 0 })]);
  });
  return (
    <svg ref={scope} {...base}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          <path className="hole" d={ROBLOX_HOLE} fill="#000" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
        </mask>
      </defs>
      <path d={ROBLOX_OUTER} fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}
