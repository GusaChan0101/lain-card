/**
 * O contorno do cartão principal com as abas penduradas na borda de baixo, como um desenho só.
 *
 * Um `border-radius` só descreve retângulos, então o vidro e a borda animada do cartão são recortados
 * por um `clip-path: path()` calculado aqui. O contorno é um polígono ortogonal percorrido no sentido
 * horário (em coordenadas de tela, y para baixo) cujos cantos são arredondados: os convexos viram
 * quinas arredondadas e os côncavos (onde a aba encontra o cartão) viram "ombros" suaves.
 */

/** Igual ao `--radius` do CSS. */
const RADIUS = 18;
/** Raio dos ombros côncavos onde a aba sai do cartão. */
const FILLET = 10;
/** Raio das quinas de baixo da aba. */
const CORNER = 12;
/** Espessura da borda animada. */
export const BORDER = 1.5;

export type Span = { from: number; to: number };

type Point = { x: number; y: number; r: number };

const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const unit = (a: Point, b: Point) => {
  const l = length(a, b);
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
};
const fixed = (value: number) => value.toFixed(2);

/**
 * O raio que cabe em cada canto. Dois cantos vizinhos dividem a aresta entre eles na proporção do que
 * pedem (um canto de 18 e um ombro de 10 numa aresta de 28 cabem inteiros), e só encolhem se faltar espaço.
 */
function fit(points: Point[], desired: number[]): number[] {
  const n = points.length;
  return desired.map((r, i) => {
    let scale = 1;
    for (const j of [(i + n - 1) % n, (i + 1) % n]) {
      const wanted = r + desired[j];
      if (wanted > 0) scale = Math.min(scale, length(points[i], points[j]) / wanted);
    }
    return r * scale;
  });
}

/** O polígono do cartão (largura × altura) com uma aba de `tab` px de altura para cada trecho em `tabs`. */
function polygon(width: number, height: number, tab: number, tabs: Span[]): Point[] {
  const points: Point[] = [
    { x: 0, y: 0, r: RADIUS },
    { x: width, y: 0, r: RADIUS },
    { x: width, y: height, r: RADIUS },
  ];
  // De trás para frente: o contorno desce o lado direito e volta pela borda de baixo, da direita para a esquerda.
  for (const { from, to } of [...tabs].sort((a, b) => b.from - a.from)) {
    points.push(
      { x: to, y: height, r: FILLET },
      { x: to, y: height + tab, r: CORNER },
      { x: from, y: height + tab, r: CORNER },
      { x: from, y: height, r: FILLET },
    );
  }
  points.push({ x: 0, y: height, r: RADIUS });
  return points;
}

/** Tira vértices repetidos ou no meio de uma reta: eles não formam canto. */
function simplify(points: Point[]): Point[] {
  const out = points.filter((p, i) => length(p, points[(i + 1) % points.length]) > 0.01);
  for (let i = 0; i < out.length && out.length > 3; ) {
    const a = out[(i + out.length - 1) % out.length];
    const b = out[i];
    const c = out[(i + 1) % out.length];
    if (Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) < 1e-6) {
      out.splice(i, 1);
      i = 0;
    } else {
      i += 1;
    }
  }
  return out;
}

/** O caminho SVG do polígono, com os cantos arredondados; `inset` > 0 encolhe o desenho para dentro. */
function contour(base: Point[], inset: number): string {
  const n = base.length;
  const prev = (i: number) => base[(i + n - 1) % n];
  const next = (i: number) => base[(i + 1) % n];
  // Cruzar a direção de chegada com a de saída: > 0 é canto convexo, < 0 é côncavo (o ombro).
  const convex = base.map((p, i) => {
    const a = unit(prev(i), p);
    const b = unit(p, next(i));
    return a.x * b.y - a.y * b.x > 0;
  });
  // O raio que cabe de verdade no cartão cheio; a borda interna parte dele, para os dois desenhos combinarem.
  const fitted = fit(
    base,
    base.map((p) => p.r),
  );

  let points = base;
  let radii = fitted;
  if (inset > 0) {
    // Cada aresta anda `inset` para dentro (a normal para dentro é (-dy, dx)); o vértice vai para o encontro das duas.
    points = base.map((p, i) => {
      const a = unit(prev(i), p);
      const b = unit(p, next(i));
      return { x: p.x + inset * (-a.y - b.y), y: p.y + inset * (a.x + b.x), r: 0 };
    });
    radii = fitted.map((r, i) => (convex[i] ? Math.max(0, r - inset) : r + inset));
  }

  const used = fit(points, radii);
  const parts: string[] = [];
  points.forEach((p, i) => {
    const before = points[(i + n - 1) % n];
    const after = points[(i + 1) % n];
    const r = used[i];
    const a = unit(before, p);
    const b = unit(p, after);
    parts.push(`${i === 0 ? "M" : "L"}${fixed(p.x - a.x * r)} ${fixed(p.y - a.y * r)}`);
    if (r > 0.01) parts.push(`A${fixed(r)} ${fixed(r)} 0 0 ${convex[i] ? 1 : 0} ${fixed(p.x + b.x * r)} ${fixed(p.y + b.y * r)}`);
  });
  return `${parts.join("")}Z`;
}

export type Outline = {
  /** O desenho inteiro: vira o recorte do vidro. */
  outer: string;
  /** Contorno externo + contorno encolhido: com `evenodd` sobra só a faixa da borda. */
  ring: string;
  /** Altura total do desenho (cartão + abas). */
  bottom: number;
};

export function outline(width: number, height: number, tab: number, tabs: Span[]): Outline {
  const base = simplify(polygon(width, height, tab, tabs));
  const outer = contour(base, 0);
  return { outer, ring: `${outer}${contour(base, BORDER)}`, bottom: height + (tabs.length > 0 ? tab : 0) };
}
