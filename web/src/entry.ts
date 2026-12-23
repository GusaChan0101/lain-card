/**
 * O clique na tela de entrada é o único gesto que o navegador aceita para liberar som: tocar uma
 * música ao abrir o site só funciona se `play()` rodar de forma síncrona dentro desse clique (no
 * Safari, até um `setTimeout` depois já é tarde). Por isso quem precisa começar algo na hora da
 * entrada se registra aqui, e o clique chama todos na mesma pilha, sem passar por estado do React.
 */
const listeners = new Set<() => void>();

export function onEnter(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function enter() {
  for (const listener of listeners) listener();
}
