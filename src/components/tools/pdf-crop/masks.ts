import { visualToOriginalRect, type NormalizedRect } from "./pdfOperations";
import type { PageRotation } from "./storage";

/**
 * Zonas tapadas de una página. Se guardan sobre la página sin el giro del usuario, para que sigan
 * encima de la misma cara aunque la página se gire después.
 */
export type Masks = Map<number, NormalizedRect[]>;

const MIN_SIDE = 0.01;

/** De la página a lo que se ve con ese giro. */
export const maskToView = (r: NormalizedRect, rot: PageRotation) =>
  visualToOriginalRect(r, ((360 - rot) % 360) as PageRotation);

/** De lo que se ve con ese giro a la página. */
export const maskFromView = visualToOriginalRect;

/** Mantiene el recuadro dentro de la página; puede ser mucho menor que un recorte. */
export function clampMask({ x, y, w, h }: NormalizedRect): NormalizedRect {
  w = Math.min(1, Math.max(MIN_SIDE, w));
  h = Math.min(1, Math.max(MIN_SIDE, h));
  return { x: Math.min(1 - w, Math.max(0, x)), y: Math.min(1 - h, Math.max(0, y)), w, h };
}

const overlap = (a: NormalizedRect, b: NormalizedRect) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? (w * h) / Math.min(a.w * a.h, b.w * b.h) : 0;
};

/** Añade a `current` los recuadros que no estén ya tapados. */
export function addMasks(current: NormalizedRect[], found: NormalizedRect[]): NormalizedRect[] {
  const out = [...current];
  for (const r of found) if (!out.some((o) => overlap(o, r) > 0.7)) out.push(r);
  return out;
}

export interface Face extends NormalizedRect { score: number }

/** Deja una sola detección por cara, la más segura. */
export function bestFaces(faces: Face[]): Face[] {
  const out: Face[] = [];
  for (const f of [...faces].sort((a, b) => b.score - a.score)) {
    if (!out.some((o) => overlap(o, f) > 0.3)) out.push(f);
  }
  return out;
}

/** El detector marca de cejas a barbilla: se amplía para tapar también pelo, orejas y cuello. */
export function padFace({ x, y, w, h }: NormalizedRect): NormalizedRect {
  const x0 = Math.max(0, x - w * 0.3), y0 = Math.max(0, y - h * 0.4);
  const x1 = Math.min(1, x + w * 1.3), y1 = Math.min(1, y + h * 1.25);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
