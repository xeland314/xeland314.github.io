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
