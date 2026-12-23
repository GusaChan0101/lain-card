/**
 * O contador de visitantes únicos. Quem conta é a Function `api/views.js` (Vercel + Redis da Upstash):
 * ela guarda só um hash HMAC do IP de cada visitante e devolve quantos hashes diferentes existem,
 * então chamar de novo com o mesmo IP não aumenta o número.
 */
export type VisitResult = { count: number } | { count: null; retry: boolean };

let pending: Promise<VisitResult> | null = null;
let known: number | null = null;

async function ask(): Promise<VisitResult> {
  try {
    const response = await fetch("/api/views", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(6000) });
    const body = (await response.json().catch(() => null)) as { count?: unknown; code?: unknown } | null;
    const count = body?.count;
    if (response.ok && typeof count === "number" && Number.isSafeInteger(count) && count >= 0) return { count };
    // Sem Function (site só estático) ou sem Redis configurado não adianta insistir; erro de servidor, sim.
    return { count: null, retry: response.status >= 500 && body?.code !== "NOT_CONFIGURED" };
  } catch {
    return { count: null, retry: true };
  }
}

/** Registra esta visita (uma só chamada por carregamento da página) e devolve o total de visitantes únicos. */
export function countVisit(): Promise<VisitResult> {
  if (known !== null) return Promise.resolve({ count: known });
  pending ??= ask().then((result) => {
    if (result.count !== null) known = result.count;
    pending = null;
    return result;
  });
  return pending;
}
