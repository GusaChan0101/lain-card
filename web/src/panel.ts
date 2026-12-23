type Layout = { side: number; bottom: number; scale: number };

// Uma janela já estreita pode ser um navegador integrado. Só uma mudança
// em um eixo, partindo de uma janela comum, sugere um painel acoplado.
export function panelOpened(before: Layout, after: Layout) {
  if (before.scale !== after.scale || before.side < 0 || before.side > 120 ||
      before.bottom < 0 || before.bottom > 230) return false;
  const widthLost = after.side - before.side;
  const heightLost = after.bottom - before.bottom;
  return (widthLost >= 240 && Math.abs(heightLost) <= 12) ||
    (heightLost >= 180 && Math.abs(widthLost) <= 12);
}
