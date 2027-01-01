export type Point = { x: number; y: number };
export type Quad = [Point, Point, Point, Point]; // TL, TR, BR, BL en normalizado 0-1 o píxeles

function solveLinear(A: number[][], b: number[]): number[] {
  const n = A.length;
  // augment
  for (let i = 0; i < n; i++) A[i].push(b[i]);
  // forward
  for (let i = 0; i < n; i++) {
    // pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    const piv = A[i][i];
    if (Math.abs(piv) < 1e-12) continue;
    for (let k = i + 1; k < n; k++) {
      const factor = A[k][i] / piv;
      for (let j = i; j <= n; j++) A[k][j] -= factor * A[i][j];
    }
  }
  // back
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = A[i][n];
    for (let j = i + 1; j < n; j++) sum -= A[i][j] * x[j];
    x[i] = sum / A[i][i];
  }
  return x;
}

// H src->dst, 3x3 con h33=1
export function getPerspectiveTransform(src: Quad, dst: Quad): number[][] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(v);
  }
  const h = solveLinear(A, b); // 8 valores
  return [
    [h[0], h[1], h[2]],
    [h[3], h[4], h[5]],
    [h[6], h[7], 1],
  ];
}

// Giro en b al ir de a a c (doble del área con signo); positivo = horario en pantalla
function turn(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
}

/**
 * Estrictamente convexo y en orden TL,TR,BR,BL (coordenadas normalizadas 0-1). Es la condición exacta
 * para que el warp no divida entre cero en ningún píxel: formal/RecortarPdf/Trapecio.lean.
 * `min` descarta también los casi aplastados.
 */
export function isConvexQuad([tl, tr, br, bl]: Quad, min = 1e-3): boolean {
  return turn(tr, br, bl) > min && turn(br, bl, tl) > min && turn(bl, tl, tr) > min && turn(tl, tr, br) > min;
}

/** Área de un cuadrilátero convexo (fórmula de los cordones). */
export function quadArea([tl, tr, br, bl]: Quad): number {
  return Math.abs(turn(bl, tl, tr) + turn(tr, br, bl)) / 2;
}

/**
 * Mueve una esquina, limitada a 0-1. Devuelve null si el trapecio dejaría de ser convexo.
 * Si ya no lo era (sesiones guardadas antes de esta comprobación), deja moverla para poder repararlo.
 */
export function moveQuadCorner(quad: Quad, corner: number, pt: Point): Quad | null {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const next = quad.map((p, i) => (i === corner ? { x: clamp(pt.x), y: clamp(pt.y) } : { ...p })) as Quad;
  return isConvexQuad(next) || !isConvexQuad(quad) ? next : null;
}

// warp src ImageData via quad (src en píxeles) a rect W×H
export function warpImageData(src: ImageData, srcQuad: Quad, dstW: number, dstH: number): ImageData {
  const dst: ImageData = new ImageData(dstW, dstH);
  const dstQuad: Quad = [
    { x: 0, y: 0 },
    { x: dstW, y: 0 },
    { x: dstW, y: dstH },
    { x: 0, y: dstH },
  ];
  // directo destino -> origen: con un trapecio convexo siempre tiene solución. Calcular origen -> destino
  // e invertir falla (página negra) si los lados prolongados se cortan en la esquina (0,0)
  const Hinv = getPerspectiveTransform(dstQuad, srcQuad);
  const sData = src.data;
  const sW = src.width, sH = src.height;
  const dData = dst.data;

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const denom = Hinv[2][0] * x + Hinv[2][1] * y + Hinv[2][2];
      const sx = (Hinv[0][0] * x + Hinv[0][1] * y + Hinv[0][2]) / denom;
      const sy = (Hinv[1][0] * x + Hinv[1][1] * y + Hinv[1][2]) / denom;
      const dx = x, dy = y;
      const dIdx = (dy * dstW + dx) * 4;
      // fuera del src -> blanco
      if (sx < 0 || sx >= sW - 1 || sy < 0 || sy >= sH - 1) {
        dData[dIdx] = 255; dData[dIdx + 1] = 255; dData[dIdx + 2] = 255; dData[dIdx + 3] = 255;
        continue;
      }
      // bilinear
      const x0 = Math.floor(sx), y0 = Math.floor(sy);
      const x1 = Math.min(x0 + 1, sW - 1), y1 = Math.min(y0 + 1, sH - 1);
      const fx = sx - x0, fy = sy - y0;
      const i00 = (y0 * sW + x0) * 4, i10 = (y0 * sW + x1) * 4, i01 = (y1 * sW + x0) * 4, i11 = (y1 * sW + x1) * 4;
      for (let c = 0; c < 3; c++) {
        const v00 = sData[i00 + c], v10 = sData[i10 + c], v01 = sData[i01 + c], v11 = sData[i11 + c];
        const v0 = v00 * (1 - fx) + v10 * fx;
        const v1 = v01 * (1 - fx) + v11 * fx;
        dData[dIdx + c] = Math.round(v0 * (1 - fy) + v1 * fy);
      }
      dData[dIdx + 3] = 255;
    }
  }
  return dst;
}
