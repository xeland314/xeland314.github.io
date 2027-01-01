const PPP = 200; // suficiente para leer e imprimir texto
const MAX_TEXT = 2200; // A4 o carta a 200 ppp; hay páginas de miles de puntos que no necesitan más
const MAX = 4000; // los móviles no admiten lienzos mucho mayores

/** Píxeles del lado mayor al convertir una página en imagen: los del escaneo, o 200 ppp si es texto. */
export function rasterLongSide(pagePoints: number, imagePixels: number): number {
  return Math.round(Math.min(MAX, Math.max(imagePixels, Math.min(MAX_TEXT, (pagePoints / 72) * PPP))));
}
