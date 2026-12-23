/** Um realce de sintaxe mínimo, só para os trechos de código que aparecem nas capas. */
export type Lang = "html" | "ts" | "rs" | "java";
export type Kind = "kw" | "str" | "com" | "tag" | "num" | "txt";
export type Token = { text: string; kind: Kind };

const KEYWORDS: Record<Lang, string[]> = {
  html: [],
  ts: ["const", "let", "await", "async", "function", "return", "new", "import", "from", "export", "if", "else"],
  rs: ["pub", "fn", "let", "mut", "use", "impl", "struct", "match", "return", "Result", "Ok", "Err"],
  java: ["public", "private", "void", "class", "new", "return", "static", "final", "if", "else"],
};

function pattern(lang: Lang): { regex: RegExp; kinds: Kind[] } {
  const parts: [string, Kind][] = [
    ["//.*", "com"],
    ["\"[^\"\\n]*\"|'[^'\\n]*'", "str"],
  ];
  if (lang === "html") parts.push(["</?[A-Za-z][\\w-]*|/?>", "tag"]);
  if (KEYWORDS[lang].length > 0) parts.push([`\\b(?:${KEYWORDS[lang].join("|")})\\b`, "kw"]);
  parts.push(["\\b\\d+(?:\\.\\d+)?\\b", "num"]);
  return { regex: new RegExp(parts.map(([source]) => `(${source})`).join("|"), "g"), kinds: parts.map(([, kind]) => kind) };
}

export function highlight(code: string, lang: Lang): Token[] {
  const { regex, kinds } = pattern(lang);
  const tokens: Token[] = [];
  let last = 0;
  for (const match of code.matchAll(regex)) {
    if (match.index > last) tokens.push({ text: code.slice(last, match.index), kind: "txt" });
    const group = match.slice(1).findIndex((value) => value !== undefined);
    tokens.push({ text: match[0], kind: kinds[group] ?? "txt" });
    last = match.index + match[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), kind: "txt" });
  return tokens;
}

/** Os primeiros `count` caracteres do trecho, ainda divididos por tipo de token. */
export function take(tokens: Token[], count: number): Token[] {
  const shown: Token[] = [];
  let left = count;
  for (const token of tokens) {
    if (left <= 0) break;
    shown.push(left >= token.text.length ? token : { ...token, text: token.text.slice(0, left) });
    left -= token.text.length;
  }
  return shown;
}
