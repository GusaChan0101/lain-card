/**
 * Carrega o conteúdo editável de `/api/content` (preenchido pelo painel admin) e o injeta em
 * `window.__SITE_CONTENT__` antes de montar o React, para o site refletir o que foi salvo.
 * Se a API falhar, o site usa os valores padrão de `content.ts`.
 */
void (async () => {
  try {
    const response = await fetch("/api/content", { cache: "no-store" });
    if (response.ok) {
      const data: unknown = await response.json();
      if (data && typeof data === "object") {
        window.__SITE_CONTENT__ = data as Window["__SITE_CONTENT__"];
      }
    }
  } catch {
    // Sem rede ou API indisponível: segue com os padrões.
  }
  await import("./main.tsx");
})();
