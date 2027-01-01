import sharp from "sharp";

/** Cuestionario inventado, parecido a una foto de pantalla. No contiene datos de nadie. */
export interface Cuestionario {
  /** Dónde empieza la plancha (0 a 1); sin ella, la página solo tiene la pregunta. */
  plancha?: number;
  fondo?: string;
  tinta?: string;
  /** Giro de la foto, en grados. */
  giro?: number;
  /** Ancho de la foto dentro de la hoja: si es menor que 1, su borde queda a la vista. */
  foto?: number;
}

export const ANCHO = 800;
export const ALTO = 566;

export function dibujarCuestionario({
  plancha, fondo = "#f4f6f8", tinta = "#123", giro = 0, foto = 1,
}: Cuestionario = {}) {
  const caja = (x: number, y: number, w: number, h: number, color: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  let s = "";
  for (let i = 0; i < 2; i++) s += caja(90, 70 + i * 16, 440 - i * 120, 6, tinta); // enunciado
  for (let i = 0; i < 4; i++) s += caja(100, 120 + i * 22, 120 + i * 15, 6, tinta); // opciones
  s += caja(440, 250, 80, 20, "#0b4a8f"); // «Siguiente página»
  if (plancha) {
    const x0 = plancha * ANCHO;
    s += caja(x0 + 60, 50, 60, 50, "#b33"); // cámara
    for (let fila = 0; fila < 22; fila++) {
      if (fila === 11) continue; // título entre dos componentes
      for (let col = 0; col < 7; col++) s += caja(x0 + col * 20, 115 + fila * 19, 16, 14, tinta);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}">
    <rect width="100%" height="100%" fill="#fff"/>
    <svg width="${ANCHO * foto}" height="${ALTO}"><rect width="100%" height="100%" fill="${fondo}"/>
    <g transform="rotate(${giro} ${ANCHO / 2} ${ALTO / 2})">${s}</g></svg></svg>`;
  return sharp(Buffer.from(svg));
}
