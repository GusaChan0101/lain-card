import type { CSSProperties } from "react";
import type { NameStyle } from "./lanyard.ts";

/**
 * O Discord guarda a fonte do nome como um número. A 15 é a "Headbang" (coleção Gothica);
 * a New Rocker, aberta (SIL OFL), é o equivalente. Outros números caem na fonte do site,
 * até alguém adicionar a fonte correspondente aqui.
 */
const FONTS: Record<number, string> = {
  15: '"New Rocker"',
};

const EFFECT = { solid: 1, gradient: 2, neon: 3, toon: 4, pop: 5, glow: 6, prism: 7, gummy: 8 } as const;

/**
 * Cores que cada efeito usa quando o Discord não manda nenhuma (lista vazia). Uma cor
 * explícita, mesmo preta (`0`), vale como está. Fonte: clientes da comunidade que leram o
 * cliente web; o Discord não documenta isso.
 */
const DEFAULT_COLORS: Record<number, number[]> = {
  [EFFECT.gradient]: [0x2aaea6, 0xffc490],
  [EFFECT.glow]: [0x2aaea6, 0xffc490],
  [EFFECT.gummy]: [0xe9a9d5, 0xa9ddf0, 0xb9a7ee, 0xb9eacb],
  [EFFECT.prism]: [0xfe9242, 0x35ec7e, 0xffe047, 0xff4cd2, 0x5865f2],
  [EFFECT.toon]: [0xf42098],
  [EFFECT.neon]: [0x691ded],
  [EFFECT.pop]: [0x0fcf86],
};

/** Fundo sobre o qual o nome é lido (a cor do cartão). */
const GROUND = 0x2b2d31;

type Rgb = [number, number, number];

const toRgb = (color: number): Rgb => [(color >> 16) & 255, (color >> 8) & 255, color & 255];
const toHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

function luminance([r, g, b]: Rgb) {
  const [lr, lg, lb] = [r, g, b].map((part) => {
    const unit = part / 255;
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrast(a: Rgb, b: Rgb) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/** A regra do Discord: clareia 5% por passo (no máximo dez) até a cor contrastar com o fundo. */
function readable(color: number, ratio: number): Rgb {
  const ground = toRgb(GROUND);
  let rgb = toRgb(color);
  let [h, s, l] = toHsl(rgb);
  for (let step = 0; step < 10 && contrast(rgb, ground) < ratio && l < 0.95; step += 1) {
    l = Math.min(1, l + 0.05);
    rgb = fromHsl([h, s, l]);
  }
  return rgb;
}

/** `rgb` com opacidade, para halos e sombras na cor do estilo. */
const alpha = (rgb: Rgb, value: number) => `rgb(${rgb.map(Math.round).join(" ")} / ${value})`;

/** A classe do efeito que precisa de CSS próprio (animação); os outros são só estilo em linha. */
export function nameEffect(style: NameStyle | null): string | undefined {
  return style?.effectId === EFFECT.toon ? "fx-toon" : undefined;
}

/**
 * Traduz o estilo do nome do Discord para CSS. As cores seguem a regra de leitura do cliente;
 * os efeitos são aproximações; só o Toon anima (o feixe), conforme visto no Discord.
 */
export function nameStyleToCss(style: NameStyle | null): CSSProperties {
  if (!style) return {};
  const css: CSSProperties = {};

  const family = style.fontId === null ? undefined : FONTS[style.fontId];
  if (family) {
    css.fontFamily = `${family}, "Geist Variable", system-ui, sans-serif`;
    // As fontes de estilo têm um só peso; o negrito do site viraria borrão sintético.
    css.fontWeight = 400;
    css.fontSize = "32px";
    css.letterSpacing = "0.015em";
  }

  const effect = style.effectId ?? EFFECT.solid;
  const given = style.colors.length > 0 ? style.colors : (DEFAULT_COLORS[effect] ?? []);
  if (given.length === 0) return css;

  const multi = effect === EFFECT.gradient || effect === EFFECT.glow || effect === EFFECT.prism;
  const inks = given.map((color) => readable(color, multi ? 2.5 : 3));
  const [main] = inks;
  const spread = (stops: Rgb[], from: number, to: number) =>
    stops.map((stop, index) => `${toHex(stop)} ${(from + ((to - from) * index) / Math.max(1, stops.length - 1)).toFixed(0)}%`).join(", ");

  const fill = (stops: Rgb[], from = 0, to = 100) => {
    css.backgroundImage = `linear-gradient(90deg, ${spread(stops, from, to)})`;
    css.backgroundClip = "text";
    css.WebkitBackgroundClip = "text";
    css.color = "transparent";
  };

  switch (effect) {
    case EFFECT.gradient:
      if (inks.length > 1) fill(inks, 10, 90);
      else css.color = toHex(main);
      break;
    case EFFECT.glow:
      if (inks.length > 1) fill(inks, 10, 90);
      else css.color = toHex(main);
      css.filter = `drop-shadow(0 0 7px ${alpha(main, 0.5)})`;
      break;
    case EFFECT.prism:
      if (inks.length > 1) fill([...inks, main]);
      else css.color = toHex(main);
      break;
    case EFFECT.gummy:
      if (inks.length > 1) fill(inks);
      else css.color = toHex(main);
      css.filter = "drop-shadow(0 1.5px 0 rgb(0 0 0 / 0.55))";
      break;
    case EFFECT.neon:
      css.color = toHex(main);
      css.textShadow = `0 0 4px ${alpha(main, 0.7)}, 0 0 12px ${alpha(main, 0.55)}, 0 0 26px ${alpha(main, 0.4)}`;
      break;
    case EFFECT.toon: {
      // Toon: preenchimento branco e contorno na cor do estilo. A cor passa pela regra de leitura
      // (o preto, `0`, é clareado só até um cinza bem escuro). O feixe que sobe de vez em quando
      // (veja `.fx-toon::after` no CSS) usa um tom um pouco mais escuro que o branco.
      const outline = readable(given[0], 1.6);
      css.color = "#fff";
      css.WebkitTextStroke = `4px ${toHex(outline)}`;
      css.paintOrder = "stroke fill";
      Object.assign(css, { "--beam": `color-mix(in srgb, ${toHex(outline)} 48%, #fff)` });
      break;
    }
    case EFFECT.pop: {
      // A sombra usa a segunda cor como veio; sem ela, preto.
      const shadow = given[1] === undefined ? toRgb(0) : toRgb(given[1]);
      css.color = toHex(main);
      css.textShadow = `2px 2px 0 ${alpha(shadow, 0.9)}`;
      break;
    }
    default:
      css.color = toHex(main);
  }

  return css;
}
