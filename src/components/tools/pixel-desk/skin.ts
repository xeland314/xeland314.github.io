// La piel del gato: se pinta una vez sobre el modelo 3D y llega a todos los cuadros.
//
// El modelo son cajas; cada cara se divide en celdas. cat-skin.png (lo hornea
// pixel-desk junto con los sprites) dice qué celda se ve en cada píxel de cada
// cuadro, así que llevar la pintura a los cuadros es consultar una tabla.
import type { CatDesign, Px } from "./design";

/** Una caja puesta en su sitio: índice y matriz 3×4, por filas, desde el cubo unidad. */
type Placed = number[];
export interface CatModel {
  boxes: { role: number; size: number[] }[];
  poses: Record<string, Placed[]>;
}
export type Skin = Record<number, number>;
export type Vec = [number, number, number];

export const SKIN_URL = "/assets/images/pixel-desk/cat-skin.png";

/** Ejes de cada cara (columna, fila). Caras: +x -x +y -y +z -z. */
const AXES = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]];

/** Centro del gato en cat.js: alrededor de él gira, y a sus lados es simétrico. */
const CENTER: Vec = [2, 13, 0];

/** Numera las celdas del modelo: una tras otra, por caja, cara, fila y columna. */
export class Cells {
  readonly total: number;
  /** Caja de cada celda. */
  readonly box: Uint8Array;
  private readonly start: number[] = [];
  private readonly mirrors: Int32Array;

  constructor(readonly model: CatModel) {
    let n = 0;
    for (const b of model.boxes) for (const [u, v] of AXES) {
      this.start.push(n);
      n += b.size[u] * b.size[v];
    }
    this.total = n;
    this.box = new Uint8Array(n);
    this.mirrors = new Int32Array(n);
    const twin = this.twins();
    this.each((cell, b, face, u, v) => {
      this.box[cell] = b;
      const size = model.boxes[b].size;
      const t = twin[b];
      this.mirrors[cell] = t < 0 ? cell
        : this.at(t, face < 2 ? 1 - face : face, face < 2 ? u : size[0] - 1 - u, v);
    });
  }

  at(box: number, face: number, u: number, v: number): number {
    return this.start[box * 6 + face] + v * this.model.boxes[box].size[AXES[face][0]] + u;
  }

  /** Zona (0-5) que tiene la celda sin pintar. */
  role(cell: number): number {
    return this.model.boxes[this.box[cell]].role;
  }

  /** La celda del otro lado del gato; ella misma si no tiene pareja. */
  mirror(cell: number): number {
    return this.mirrors[cell];
  }

  /** Todas las celdas de la caja a la que pertenece. */
  piece(cell: number): number[] {
    const out: number[] = [];
    const b = this.box[cell];
    for (let i = this.start[b * 6]; i < this.total && this.box[i] === b; i++) out.push(i);
    return out;
  }

  private each(fn: (cell: number, box: number, face: number, u: number, v: number) => void) {
    this.model.boxes.forEach((b, i) => AXES.forEach(([au, av], face) => {
      for (let v = 0; v < b.size[av]; v++) for (let u = 0; u < b.size[au]; u++) fn(this.at(i, face, u, v), i, face, u, v);
    }));
  }

  /** La caja simétrica de cada una, de pie y de frente; -1 si no hay. */
  private twins(): number[] {
    const placed = new Map(this.model.poses.stand.map((m) => [m[0], m]));
    return this.model.boxes.map((b, i) => {
      const m = placed.get(i);
      // Girada (la cola), su izquierda no es la del gato.
      if (!m || [2, 3, 5, 7, 9, 10].some((k) => Math.abs(m[k]) > 0.01)) return -1;
      for (const [j, o] of placed) {
        const same = this.model.boxes[j].size.every((s, k) => s === b.size[k]);
        if (same && Math.abs(m[4] + o[4] - 2 * CENTER[0]) < 0.1 && Math.abs(m[8] - o[8]) < 0.1 && Math.abs(m[12] - o[12]) < 0.1) return j;
      }
      return -1;
    });
  }
}

interface Frame { x: number; y: number; w: number; h: number }

/** Lee cat-skin.png: por cuadro, la celda de cada píxel o -1. */
export function readSkinMap(rgba: ArrayLike<number>, width: number, frames: Frame[], cells: Cells): Int32Array[] {
  return frames.map((f) => {
    const out = new Int32Array(f.w * f.h).fill(-1);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const i = ((f.y + y) * width + f.x + x) * 4;
      if (rgba[i + 3] && rgba[i]) out[y * f.w + x] = cells.at(rgba[i] - 1, rgba[i + 1] >> 5, rgba[i + 1] & 31, rgba[i + 2]);
    }
    return out;
  });
}

/**
 * El gato con la pintura de la piel llevada a cada cuadro. Esos píxeles van
 * marcados con un cuarto número, para que se les dé su sombra; lo retocado a
 * mano en un cuadro manda.
 */
export function spreadSkin(d: CatDesign, map: Int32Array[], frames: Frame[], roles: Uint8Array[]): CatDesign {
  if (!d.skin || !Object.keys(d.skin).length) return d;
  const ov: CatDesign["ov"] = { ...d.ov };
  map.forEach((cells, fi) => {
    const w = frames[fi].w;
    const byHand = new Set((d.ov[fi] ?? []).map((p) => p[1] * w + p[0]));
    const px: Px[] = [];
    cells.forEach((cell, i) => {
      const v = cell < 0 ? undefined : d.skin![cell];
      if (v !== undefined && v !== roles[fi][i] + 1 && !byHand.has(i)) px.push([i % w, Math.floor(i / w), v, 1]);
    });
    if (px.length) ov[fi] = px.concat(d.ov[fi] ?? []);
  });
  return { ...d, ov };
}

// ── El modelo, visto desde cualquier lado ───────────────────────────────────
export interface View {
  w: number;
  h: number;
  /** Celda de cada píxel, o -1. */
  cell: Int32Array;
  /** Luz de cada píxel. */
  light: Float32Array;
}

const LIGHT: Vec = [-0.42, 0.62, 0.66];

/** Dibuja una pose girada `yaw` y `pitch` (radianes), a `zoom` píxeles por unidad. */
export function render(cells: Cells, pose: string, yaw: number, pitch: number, zoom: number, w: number, h: number): View {
  const cell = new Int32Array(w * h).fill(-1);
  const light = new Float32Array(w * h);
  const depth = new Float32Array(w * h).fill(-Infinity);
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const turn = (x: number, y: number, z: number): Vec => {
    const z1 = -sy * x + cy * z;
    return [cy * x + sy * z, cp * y - sp * z1, sp * y + cp * z1];
  };
  for (const m of cells.model.poses[pose]) {
    const size = cells.model.boxes[m[0]].size;
    const c = turn(m[4] - CENTER[0], m[8] - CENTER[1], m[12] - CENTER[2]);
    const ax = [0, 1, 2].map((k) => turn(m[1 + k], m[5 + k], m[9 + k]));
    // Los ejes son perpendiculares: la inversa es proyectar sobre cada uno.
    const inv = ax.map((a) => { const q = a[0] ** 2 + a[1] ** 2 + a[2] ** 2; return a.map((v) => v / q); });
    const lit = ax.map((a) => (a[0] * LIGHT[0] + a[1] * LIGHT[1] + a[2] * LIGHT[2]) / Math.hypot(...a));
    const rx = (Math.abs(ax[0][0]) + Math.abs(ax[1][0]) + Math.abs(ax[2][0])) / 2;
    const ry = (Math.abs(ax[0][1]) + Math.abs(ax[1][1]) + Math.abs(ax[2][1])) / 2;
    const x0 = Math.max(0, Math.floor((c[0] - rx) * zoom + w / 2)), x1 = Math.min(w - 1, Math.ceil((c[0] + rx) * zoom + w / 2));
    const y0 = Math.max(0, Math.floor(h / 2 - (c[1] + ry) * zoom)), y1 = Math.min(h - 1, Math.ceil(h / 2 - (c[1] - ry) * zoom));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const X = (px + 0.5 - w / 2) / zoom - c[0], Y = (h / 2 - py - 0.5) / zoom - c[1];
      // Por dónde entra la mirada, que viene de +z, y por dónde sale.
      let near = Infinity, far = -Infinity, axis = -1;
      for (let k = 0; k < 3; k++) {
        const e = inv[k][0] * X + inv[k][1] * Y, g = inv[k][2];
        if (Math.abs(g) < 1e-9) { if (Math.abs(e) > 0.5) near = -Infinity; continue; }
        const s = g > 0 ? 0.5 : -0.5;
        const hi = (s - e) / g;
        if (hi < near) { near = hi; axis = k; }
        far = Math.max(far, (-s - e) / g);
      }
      const i = py * w + px;
      if (axis < 0 || near < far || near + c[2] <= depth[i]) continue;
      depth[i] = near + c[2];
      const plus = inv[axis][2] > 0;
      const face = axis * 2 + (plus ? 0 : 1);
      const grid = (k: number) => Math.max(0, Math.min(size[k] - 1,
        Math.floor((inv[k][0] * X + inv[k][1] * Y + inv[k][2] * near + 0.5) * size[k] + 0.001)));
      cell[i] = cells.at(m[0], face, grid(AXES[face][0]), grid(AXES[face][1]));
      light[i] = 0.7 + 0.35 * Math.max(0, plus ? lit[axis] : -lit[axis]);
    }
  }
  return { w, h, cell, light };
}

/** Las celdas que se ven a menos de `r` píxeles de un punto. */
export function cellsNear(view: View, x: number, y: number, r: number): number[] {
  const out = new Set<number>();
  for (let j = Math.ceil(-r); j <= r; j++) for (let i = Math.ceil(-r); i <= r; i++) {
    const px = x + i, py = y + j;
    if (i * i + j * j > r * r || px < 0 || py < 0 || px >= view.w || py >= view.h) continue;
    const c = view.cell[py * view.w + px];
    if (c >= 0) out.add(c);
  }
  return [...out];
}
