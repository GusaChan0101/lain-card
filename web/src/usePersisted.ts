import { useCallback, useState } from "react";

/**
 * Um estado que sobrevive à recarga da página, guardado em `localStorage`. O `parse` valida o que
 * foi lido (qualquer coisa fora do formato esperado vira o valor padrão), e sem armazenamento
 * disponível a escolha vale só nesta visita.
 */
export function usePersisted<T>(key: string, fallback: T, parse: (value: unknown) => T | null) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const stored = parse(JSON.parse(raw));
        if (stored !== null) return stored;
      }
    } catch {
      // Valor ilegível ou armazenamento bloqueado: usa o padrão.
    }
    return fallback;
  });

  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Sem armazenamento: a escolha vale só nesta visita.
      }
    },
    [key],
  );

  return [value, set] as const;
}

export const asBoolean = (value: unknown) => (typeof value === "boolean" ? value : null);
export const asUnit = (value: unknown) => (typeof value === "number" && value >= 0 && value <= 1 ? value : null);
