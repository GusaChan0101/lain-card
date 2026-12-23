/**
 * O cursor do site: uma bolinha branca e macia que segue o mouse deixando um rastro, desenhada num
 * canvas por cima de tudo (o cursor de verdade fica escondido só enquanto isto funciona).
 *
 * - Andando: a bolinha vai exatamente onde o ponteiro está e o rastro é o caminho que ela acabou de
 *   fazer, saindo do círculo da própria bolinha, afinando e esmaecendo até sumir.
 * - Clicando ou segurando: ela encolhe (como uma gotinha apertada) e volta com um quique ao soltar.
 *
 * Tudo roda num único laço de `requestAnimationFrame`, que só existe enquanto há o que desenhar, e o
 * estado vive em variáveis locais: o React não participa dos quadros.
 */

/** Raio da bolinha, em px. */
const RADIUS = 6;
/** Quanto tempo (ms) um pedaço do rastro leva para sumir. */
const TRAIL_LIFE = 300;
/** Distância mínima (px) entre dois pontos guardados do rastro: o mouse entrega coordenadas inteiras e mais perto que isso é só tremor. */
const SPACING = 4;
/** Passo (px) da curva suave que é desenhada entre os pontos guardados. */
const STEP = 2.5;
/** Limite de pontos da curva por quadro, para um movimento muito longo não pesar. */
const MAX_POINTS = 320;
/** O quanto o rastro é mais fino que a bolinha na junção. */
const TAIL = 0.88;

type Sample = { x: number; y: number; t: number };
type Spot = { x: number; y: number; age: number };
type Point = { x: number; y: number; w: number };

export function startCursor(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d");
  if (!context) return () => undefined;
  const ctx: CanvasRenderingContext2D = context;
  const root = document.documentElement;

  let dpr = 1;
  let mx = 0;
  let my = 0;
  let placed = false;
  let inside = false;
  let pressed = false;

  let show = 0;
  let press = 1;
  let pressVelocity = 0;
  let last = 0;
  let lastEvent = 0;
  let raf = 0;
  /** Os pontos guardados do rastro, do mais velho ao mais novo. Uma vez guardado, um ponto não muda mais: assim a borda não "treme" de um quadro para o outro. */
  const trail: Sample[] = [];
  /** Os pontos que o navegador entregou desde o último quadro (vários por quadro com o mouse rápido). */
  const queue: Sample[] = [];

  // O retângulo sujo do quadro anterior: só ele é apagado, em vez da tela inteira.
  const box = { x0: 0, y0: 0, x1: 0, y1: 0, used: false };
  const mark = (x: number, y: number, r: number) => {
    if (!box.used) {
      box.x0 = x - r;
      box.y0 = y - r;
      box.x1 = x + r;
      box.y1 = y + r;
      box.used = true;
      return;
    }
    box.x0 = Math.min(box.x0, x - r);
    box.y0 = Math.min(box.y0, y - r);
    box.x1 = Math.max(box.x1, x + r);
    box.y1 = Math.max(box.y1, y + r);
  };

  /**
   * A curva suave do rastro, da cabeça (a bolinha) até a ponta: os pontos guardados passam por um filtro que tira
   * o tremor das coordenadas inteiras e uma spline de Catmull-Rom os liga em passos curtos, com a idade e, daí, a
   * largura variando junto.
   */
  function curve(now: number, radius: number): Point[] {
    const spots: Spot[] = [{ x: mx, y: my, age: 0 }];
    for (let i = trail.length - 1; i >= 0; i -= 1) {
      const s = trail[i];
      const age = (now - s.t) / TRAIL_LIFE;
      if (age >= 1) break;
      const before = spots[spots.length - 1];
      if (Math.hypot(s.x - before.x, s.y - before.y) < 1.5) continue;
      spots.push({ x: s.x, y: s.y, age: Math.max(age, 0) });
    }
    if (spots.length < 2) return [];

    // Média 1-2-1, duas vezes, nos pontos do meio: a cabeça fica exatamente no ponteiro e a ponta onde estava.
    for (let pass = 0; pass < 2; pass += 1) {
      const from = spots.map((p) => ({ x: p.x, y: p.y }));
      for (let i = 1; i < spots.length - 1; i += 1) {
        spots[i].x = from[i - 1].x * 0.25 + from[i].x * 0.5 + from[i + 1].x * 0.25;
        spots[i].y = from[i - 1].y * 0.25 + from[i].y * 0.5 + from[i + 1].y * 0.25;
      }
    }

    // Distribui o limite pela curva inteira. Interromper a spline no meio e acrescentar
    // a ponta diretamente desenhava uma reta atravessando o restante da curva.
    const segments: number[] = [];
    let total = 0;
    for (let i = 1; i < spots.length; i += 1) {
      const a = spots[i - 1];
      const b = spots[i];
      const steps = Math.max(1, Math.min(10, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP)));
      segments.push(steps);
      total += steps;
    }
    const stride = Math.max(1, total / (MAX_POINTS - 1));
    let offset = 0;
    const points: Point[] = [];
    const width = (age: number) => radius * TAIL * (1 - Math.min(age, 1)) ** 1.25;
    for (let i = 0; i < segments.length; i += 1) {
      const p0 = spots[Math.max(0, i - 1)];
      const p1 = spots[i];
      const p2 = spots[i + 1];
      const p3 = spots[Math.min(spots.length - 1, i + 2)];
      const steps = segments[i];
      while (points.length < MAX_POINTS - 1 && points.length * stride < offset + steps) {
        const t = (points.length * stride - offset) / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3);
        const y = 0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3);
        points.push({ x, y, w: width(p1.age + (p2.age - p1.age) * t) });
      }
      offset += steps;
    }
    const tip = spots[spots.length - 1];
    points.push({ x: tip.x, y: tip.y, w: width(tip.age) });
    // A cabeça sempre tem o raio da bolinha, é dela que a cauda sai.
    points[0].w = radius;
    return points;
  }

  /**
   * Um "tubo" afinado ao longo dos pontos: trapézios ligando cada par e círculos de vez em quando, todos no mesmo
   * sentido de giro e num caminho só. Preenchido de uma vez (regra nonzero), o conjunto é a união das peças: não deixa
   * buraco nem emenda, mesmo numa curva fechada, e o rastro passando por cima de si mesmo não clareia duas vezes.
   */
  function tube(points: Point[]): Path2D {
    const path = new Path2D();
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      if (p.w > 0.1 && (i === 0 || i % 2 === 0)) {
        path.moveTo(p.x + p.w, p.y);
        path.arc(p.x, p.y, p.w, 0, Math.PI * 2, true);
      }
      const q = points[i + 1];
      if (q) {
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const length = Math.hypot(dx, dy) || 1;
        const nx = -dy / length;
        const ny = dx / length;
        path.moveTo(p.x + nx * p.w, p.y + ny * p.w);
        path.lineTo(q.x + nx * q.w, q.y + ny * q.w);
        path.lineTo(q.x - nx * q.w, q.y - ny * q.w);
        path.lineTo(p.x - nx * p.w, p.y - ny * p.w);
        path.closePath();
      }
    }
    return path;
  }

  function drawTrail(now: number, radius: number, alpha: number) {
    const points = curve(now, radius);
    if (points.length < 2) return;
    for (let i = 0; i < points.length; i += 4) mark(points[i].x, points[i].y, radius + 24);
    mark(points[points.length - 1].x, points[points.length - 1].y, radius + 24);

    // Branco na cabeça, esmaecendo para um lilás bem claro, e some na ponta. O degradê é radial a partir da cabeça
    // (a cor depende só da distância até ela): um degradê reto da cabeça à cauda deixava trechos transparentes
    // no meio quando o caminho fazia curva.
    const head = points[0];
    let reach = 12;
    for (const p of points) reach = Math.max(reach, Math.hypot(p.x - head.x, p.y - head.y));
    const gradient = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, reach);
    gradient.addColorStop(0, `rgba(255,255,255,${0.97 * alpha})`);
    gradient.addColorStop(0.55, `rgba(226,230,255,${0.52 * alpha})`);
    gradient.addColorStop(1, "rgba(165,176,255,0)");
    const path = tube(points);

    // O brilho vem num passe só dele: a forma é desenhada longe da tela e só a sombra cai no lugar. Desenhar o
    // brilho junto do preenchimento, que é semitransparente, deixava um aro acinzentado em volta do rastro.
    const far = 4000;
    ctx.save();
    ctx.translate(-far, 0);
    ctx.shadowOffsetX = far * dpr;
    ctx.shadowColor = `rgba(255,255,255,${0.32 * alpha})`;
    ctx.shadowBlur = 10 * dpr;
    ctx.fillStyle = gradient;
    ctx.fill(path);
    ctx.restore();

    ctx.fillStyle = gradient;
    ctx.fill(path);
  }

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    const k = (rate: number) => 1 - Math.exp(-rate * dt);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (box.used) ctx.clearRect(box.x0 - 4, box.y0 - 4, box.x1 - box.x0 + 8, box.y1 - box.y0 + 8);
    box.used = false;

    // Os pontos novos entram no rastro na ordem em que aconteceram; os colados no último guardado são só tremor.
    for (const sample of queue) {
      const prev = trail[trail.length - 1];
      if (!prev || Math.hypot(sample.x - prev.x, sample.y - prev.y) >= SPACING) trail.push(sample);
    }
    queue.length = 0;
    while (trail.length > 0 && now - trail[0].t > TRAIL_LIFE) trail.shift();

    show += ((inside ? 1 : 0) - show) * k(12);
    // Um quique: o aperto vai a 0,62 e volta passando um pouquinho de 1.
    pressVelocity += ((pressed ? 0.62 : 1) - press) * 420 * dt;
    pressVelocity *= Math.exp(-14 * dt);
    press += pressVelocity * dt;

    const radius = RADIUS * show * press;

    // Rastro, depois a bolinha por cima, sem contorno: a cauda nasce do mesmo círculo e das mesmas cores.
    if (show > 0.02) {
      drawTrail(now, radius, show);
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(radius, 0.1), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.98 * show})`;
      ctx.fill();
      mark(mx, my, radius + 24);
    }

    // O laço só continua enquanto há o que mostrar ou o ponteiro está na página.
    if (inside || show > 0.02 || trail.length > 0) raf = requestAnimationFrame(frame);
  }

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * dpr);
    const height = Math.round(window.innerHeight * dpr);
    // Atribuir largura/altura apaga o desenho: só se o tamanho mudou de verdade, e o laço volta a desenhar logo em seguida.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      box.used = false;
      if (placed) wake();
    }
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    // Com o mouse rápido o navegador junta vários movimentos num só evento; os intermediários dão a curva de verdade.
    // O horário vem de `performance.now()` na chegada (o `timeStamp` do evento pode usar outro relógio e os pontos
    // nunca envelheceriam); os intermediários se espalham pelo intervalo desde o evento anterior.
    const arrived = performance.now();
    const parts = event.getCoalescedEvents?.() ?? [];
    const list = parts.length > 0 ? parts : [event];
    const gap = Math.min(arrived - lastEvent, 40) / list.length;
    list.forEach((part, index) => queue.push({ x: part.clientX, y: part.clientY, t: arrived - (list.length - 1 - index) * gap }));
    lastEvent = arrived;
    if (queue.length > 400) queue.splice(0, queue.length - 400);
    mx = event.clientX;
    my = event.clientY;
    inside = true;
    if (!placed) {
      placed = true;
      // O cursor de verdade só some depois que o nosso tem onde aparecer.
      root.classList.add("has-cursor");
    }
    wake();
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pressed = true;
    wake();
  };
  const release = (event?: PointerEvent) => {
    if (event?.pointerType === "touch") return;
    pressed = false;
    wake();
  };
  const onLeave = () => {
    inside = false;
    pressed = false;
    // O movimento fora da janela é desconhecido. Não ligue a saída à reentrada.
    trail.length = 0;
    queue.length = 0;
  };
  const onEnter = () => {
    if (placed) {
      inside = true;
      wake();
    }
  };
  const onCancel = () => release();

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", release, { passive: true });
  window.addEventListener("pointercancel", onCancel, { passive: true });
  window.addEventListener("blur", onLeave);
  root.addEventListener("mouseleave", onLeave);
  root.addEventListener("mouseenter", onEnter);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("blur", onLeave);
    root.removeEventListener("mouseleave", onLeave);
    root.removeEventListener("mouseenter", onEnter);
    root.classList.remove("has-cursor");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}
