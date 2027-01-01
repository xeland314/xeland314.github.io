/**
 * Busca la barra lateral de un cuestionario (plancha de números y cámara) por su forma, no por su
 * color: muchas filas de casillas apiladas con un canal limpio a la izquierda. Así funciona con
 * fotos de pantalla de cualquier tinte, algo inclinadas o con la plancha cortada por el borde.
 */

type Pixels = Pick<ImageData, "data" | "width" | "height">;

const DARK = 1, LIGHT = 2;

/** Trazos: píxeles que se apartan del brillo medio de su alrededor, hacia claro o hacia oscuro. */
function strokes({ data, width: W, height: H }: Pixels, radius: number): Uint8Array {
  const lum = new Float32Array(W * H);
  const sum = new Float64Array((W + 1) * (H + 1)); // imagen integral
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4;
      const l = (data[p] + data[p + 1] + data[p + 2]) / 3;
      lum[y * W + x] = l;
      row += l;
      sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row;
    }
  }
  const mean = (x0: number, y0: number, x1: number, y1: number) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    const total = sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0];
    return total / ((x1 - x0) * (y1 - y0));
  };
  const diff = new Int16Array(W * H);
  const hist = new Uint32Array(256);
  for (let y = 0; y < H; y++) {
    const y0 = y - radius, y1 = y + radius + 1;
    for (let x = 0; x < W; x++) {
      const x0 = x - radius, x1 = x + radius + 1;
      // media de 3×3 contra media del alrededor: quita el grano de la foto
      const d = Math.round(mean(x - 1, y - 1, x + 2, y + 2) - mean(x0, y0, x1, y1));
      diff[y * W + x] = d;
      if (lum[y * W + x] < 253) hist[Math.abs(d)]++; // el blanco puro del margen no dice nada del ruido
    }
  }
  // el umbral sale del ruido de la propia foto: las pálidas necesitan uno bajo
  const half = hist.reduce((a, b) => a + b, 0) / 2;
  let noise = 0;
  for (let seen = hist[0]; seen < half && noise < 255; ) seen += hist[++noise];
  const minContrast = Math.max(4, Math.min(12, 3 * noise + 2));
  const out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) if (Math.abs(diff[i]) > minContrast) out[i] = diff[i] < 0 ? DARK : LIGHT;
  return withoutLongLines(out, W, H);
}

/**
 * Quita los trazos largos y seguidos (borde de la foto, marco del monitor). Una columna de casillas
 * no lo es: alterna el oscuro de la casilla con el claro del hueco.
 */
function withoutLongLines(ink: Uint8Array, W: number, H: number): Uint8Array {
  const out = ink.slice();
  const sweep = (lines: number, length: number, step: number, next: number, max: number) => {
    for (let l = 0; l < lines; l++) {
      for (let i = 1, start = 0; i <= length; i++) {
        const kind = ink[l * next + start * step];
        if (i < length && ink[l * next + i * step] === kind) continue;
        if (kind && i - start > max) for (let k = start; k < i; k++) out[l * next + k * step] = 0;
        start = i;
      }
    }
  };
  sweep(W, H, W, 1, H * 0.12);
  sweep(H, W, 1, W, W * 0.12);
  return out;
}

export interface Sidebar {
  /** Dónde cortar, de 0 a 1: todo lo que queda a la izquierda está libre de la barra. */
  cut: number;
  /** Fracción de filas ocupadas por la barra; cuanto mayor, más seguro. */
  score: number;
}

export function findSidebar(image: Pixels): Sidebar | null {
  const { width: W, height: H } = image;
  const px = (f: number) => Math.max(2, Math.round(W * f));
  const ink = strokes(image, px(0.015));
  const acc = new Uint16Array((W + 1) * H); // trazos acumulados por fila
  let first = H, last = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) acc[y * (W + 1) + x + 1] = acc[y * (W + 1) + x] + (ink[y * W + x] ? 1 : 0);
    if (acc[y * (W + 1) + W] > W * 0.01) { first = Math.min(first, y); last = y; }
  }
  const rows = last - first + 1;
  if (rows < H * 0.2) return null;
  const count = (y: number, a: number, b: number) => {
    const lo = Math.max(0, Math.min(W, a)), hi = Math.max(0, Math.min(W, b));
    return acc[y * (W + 1) + hi] - acc[y * (W + 1) + lo];
  };

  const gap = px(0.01), band = px(0.05), near = px(0.12), mid = (first + last) / 2;
  const measured = Math.floor(rows / 2); // mira una de cada dos filas

  /** Qué tan bien separa la recta que pasa por `x` a media altura con esa inclinación. */
  const score = (x: number, slope: number): number => {
    let right = 0, left = 0, busy = 0, runs = 0, prev = false;
    for (let y = first; y <= last; y += 2) {
      const at = Math.round(x + (y - mid) * slope);
      if (count(y, at - gap, at) >= 2) left++;
      if (count(y, at - near, at - gap) >= 3) busy++;
      const on = count(y, at, at + band) >= 2;
      if (on) { right++; if (!prev) runs++; }
      prev = on;
    }
    // junto a la barra, una pregunta deja casi todo en blanco; una tabla o una cédula, no
    if (left > measured * 0.25 || busy > measured * 0.5 || runs < 6) return 0;
    return (right - 2 * left) / measured;
  };

  let best = { x: 0, slope: 0, score: 0 };
  const probe = (x: number, slope: number) => {
    const value = score(x, slope);
    if (value > best.score) best = { x, slope, score: value };
  };
  const end = W - px(0.012);
  for (let k = -7; k <= 7; k++) for (let x = Math.round(W * 0.6); x < end; x += 3) probe(x, k * 0.02);
  if (!best.score) return null;
  const { x: cx, slope: cs } = best;
  for (let k = -3; k <= 3; k++) for (let x = cx - 4; x <= cx + 4; x++) probe(x, cs + k * 0.005);
  if (best.score < 0.25) return null;

  // el corte va pegado a la barra, para no morder la pregunta: se avanza a la derecha mientras la
  // barra siga entera y el canal limpio
  let { x } = best;
  while (x + 1 < end && score(x + 1, best.slope) >= best.score * 0.93) x++;
  // con la barra inclinada manda su punto más a la izquierda
  let edge = W;
  for (let y = first; y <= last; y++) {
    const at = Math.round(x + (y - mid) * best.slope);
    if (count(y, at, at + band) >= 2) edge = Math.min(edge, at);
  }
  const cut = (edge - 1) / W;
  // ninguna barra ocupa más de un tercio, y cortar tan adentro exige más certeza
  if (cut < 0.65 || (cut < 0.76 && best.score < 0.4)) return null;
  return { cut, score: best.score };
}
