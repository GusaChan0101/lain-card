/** Letra sincronizada no formato LRC: cada linha começa com um ou mais carimbos `[mm:ss.cc]`. */
export type LyricLine = { time: number; text: string };

const STAMP = /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g;

export function parseLrc(source: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(STAMP)];
    // Linhas de metadados (`[ar:...]`, `[ti:...]`) não têm carimbo de tempo e ficam de fora.
    if (stamps.length === 0) continue;
    const text = raw.replace(STAMP, "").trim();
    for (const stamp of stamps) lines.push({ time: Number(stamp[1]) * 60 + Number(stamp[2]), text });
  }
  return lines.sort((a, b) => a.time - b.time);
}

/** O índice da linha que vale em `time` (a última cujo carimbo já passou), ou -1 antes da primeira. */
export function lineAt(lines: LyricLine[], time: number): number {
  let low = 0;
  let high = lines.length - 1;
  let found = -1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (lines[middle].time <= time) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return found;
}
