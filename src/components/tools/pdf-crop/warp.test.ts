import { afterEach, describe, expect, it, vi } from "vitest";
import { detectTrapezoidQuad } from "./detectQuad";
import {
  getPerspectiveTransform, isConvexQuad, moveQuadCorner, quadArea, warpImageData,
  type Point, type Quad,
} from "./warp";

// Fórmula de formal/RecortarPdf/Trapecio.lean: peso de cada esquina = giro en la opuesta.
const giro = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);

function pesos([tl, tr, br, bl]: Quad) {
  return [giro(tr, br, bl), giro(br, bl, tl), giro(bl, tl, tr), giro(tl, tr, br)];
}

const W = 1200;
const H = 1697;
const destino: Quad = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];

function azar(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("homografía: el código coincide con el modelo demostrado en Lean", () => {
  it("destino → origen es la fórmula de los pesos en trapecios convexos", () => {
    const r = azar(42);
    let probados = 0;
    while (probados < 300) {
      const q = [[0, 0], [0.6, 0], [0.6, 0.6], [0, 0.6]].map(([x, y]) => ({
        x: (x + r() * 0.4) * W,
        y: (y + r() * 0.4) * H,
      })) as Quad;
      const w = pesos(q);
      if (w.some((p) => p < 0.01 * W * H)) continue;
      probados++;
      const m = getPerspectiveTransform(destino, q);
      const [tl, tr, , bl] = q;
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1], [r(), r()], [r(), r()]]) {
        const denom = w[0] + (w[1] - w[0]) * s + (w[3] - w[0]) * t;
        const num = (k: "x" | "y") =>
          w[0] * tl[k] + (w[1] * tr[k] - w[0] * tl[k]) * s + (w[3] * bl[k] - w[0] * tl[k]) * t;
        const x = s * W;
        const y = t * H;
        const d = m[2][0] * x + m[2][1] * y + m[2][2];
        expect(denom).toBeGreaterThan(0);
        expect(d).toBeCloseTo(denom / w[0], 6);
        expect((m[0][0] * x + m[0][1] * y + m[0][2]) / d).toBeCloseTo(num("x") / denom, 5);
        expect((m[1][0] * x + m[1][1] * y + m[1][2]) / d).toBeCloseTo(num("y") / denom, 5);
      }
    }
  });
});

class FakeImageData {
  data: Uint8ClampedArray;
  constructor(public width: number, public height: number) {
    this.data = new Uint8ClampedArray(width * height * 4);
  }
}
const cuad = (...p: [number, number][]) => p.map(([x, y]) => ({ x, y })) as Quad;
const unidad = cuad([0, 0], [1, 0], [1, 1], [0, 1]);

afterEach(() => vi.unstubAllGlobals());

describe("warpImageData", () => {
  it("no deja la página negra si los lados apuntan a la esquina (0,0)", () => {
    vi.stubGlobal("ImageData", FakeImageData);
    const src = new FakeImageData(120, 160);
    src.data.fill(200);
    const radial = cuad([30, 80], [60, 40], [120, 80], [60, 160]);
    const { data } = warpImageData(src as unknown as ImageData, radial, 120, 160);
    let negros = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 200) negros++;
    expect(negros).toBe(0);
  });

  it("lleva cada esquina del trapecio a la de la salida", () => {
    vi.stubGlobal("ImageData", FakeImageData);
    const src = new FakeImageData(100, 100);
    // rojo = x, verde = y: el color de salida dice de dónde se leyó
    for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) src.data.set([x, y, 0, 255], (y * 100 + x) * 4);
    const { data } = warpImageData(src as unknown as ImageData, cuad([20, 10], [80, 15], [90, 85], [10, 90]), 100, 100);
    const en = (x: number, y: number) => [data[(y * 100 + x) * 4], data[(y * 100 + x) * 4 + 1]];
    for (const [x, y, ex, ey] of [[0, 0, 20, 10], [99, 0, 80, 15], [99, 99, 90, 85], [0, 99, 10, 90]]) {
      const [rx, ry] = en(x, y);
      expect(Math.abs(rx - ex)).toBeLessThanOrEqual(2);
      expect(Math.abs(ry - ey)).toBeLessThanOrEqual(2);
    }
  });
});

describe("trapecios convexos", () => {
  it("isConvexQuad rechaza cruzados, cóncavos, en espejo y aplastados", () => {
    expect(isConvexQuad(unidad)).toBe(true);
    expect(isConvexQuad(cuad([0.1, 0.1], [0.9, 0.9], [0.9, 0.1], [0.1, 0.9]))).toBe(false);
    expect(isConvexQuad(cuad([0, 0], [1, 0], [0.25, 0.25], [0, 1]))).toBe(false);
    expect(isConvexQuad(cuad([1, 0], [0, 0], [0, 1], [1, 1]))).toBe(false);
    expect(isConvexQuad(cuad([0, 0], [1, 0], [1, 0], [0, 0]))).toBe(false);
  });

  it("moveQuadCorner limita a 0-1, frena lo no convexo y deja reparar", () => {
    expect(moveQuadCorner(unidad, 2, { x: 0.8, y: 1.3 })?.[2]).toEqual({ x: 0.8, y: 1 });
    expect(moveQuadCorner(unidad, 2, { x: 0.2, y: 0.2 })).toBeNull();
    expect(unidad[2]).toEqual({ x: 1, y: 1 });
    const concavo = cuad([0, 0], [1, 0], [0.25, 0.25], [0, 1]);
    expect(moveQuadCorner(concavo, 2, { x: 0.3, y: 0.3 })).not.toBeNull();
  });

  it("quadArea acierta en trapecios asimétricos", () => {
    expect(quadArea(unidad)).toBeCloseTo(1, 10);
    expect(quadArea(cuad([0, 0], [1, 0], [0.2, 1], [0, 1]))).toBeCloseTo(0.6, 10);
  });

  it("detectTrapezoidQuad ya no descarta un papel asimétrico", () => {
    const n = 160;
    const papel = cuad([0.23, 0.16], [0.79, 0.19], [0.75, 0.93], [0.11, 0.79]);
    const img = new FakeImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dentro = papel.every((a, i) => giro(a, papel[(i + 1) % 4], { x: x / n, y: y / n }) >= 0);
      if (dentro) img.data.fill(255, (y * n + x) * 4, (y * n + x) * 4 + 4);
    }
    const q = detectTrapezoidQuad(img as unknown as ImageData);
    expect(q).not.toBeNull();
    expect(isConvexQuad(q!)).toBe(true);
  });
});
