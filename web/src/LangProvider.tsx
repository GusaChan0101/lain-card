import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { LangContext, STORAGE_KEY, dictionaries, detectLang, localeOf, type Lang, type LangContextValue } from "./i18n.ts";

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);
  const locale = localeOf(lang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sem armazenamento: a escolha vale só nesta visita.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.querySelector('meta[name="description"]')?.setAttribute("content", dictionaries[lang].description);
  }, [lang, locale]);

  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      locale,
      setLang,
      t: (key) => dictionaries[lang][key],
      text: (entry) => entry[lang],
    }),
    [lang, locale, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
