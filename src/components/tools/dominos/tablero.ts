/** Dibuja un tablero completo como un único SVG: sirve igual en pantalla, en PNG y al imprimir. */
import { getPips } from "./svg";
import { esHueco, type Ficha, type Mitad, type Posicion, type Tablero } from "./estrategias";
import type { Opcion } from "./ejercicios";
import type { PipCount } from "./types";

const W = 60;
const H = 120;
const GAP = 16;
const MARGEN = 16;

export interface OpcionesDibujo {
  /** Numera las fichas en el orden de lectura. */
  recorrido?: Posicion[];
  /** Muestra la solución en el hueco. */
  revelar?: Ficha;
}

interface Colocada {
  ficha: Ficha;
  pos: Posicion;
  cx: number;
  cy: number;
  giro: number;
}

function colocar(t: Tablero): { fichas: Colocada[]; ancho: number; alto: number } {
  if (t.forma === "circular") {
    const n = t.filas[0].length;
    // El borde interior debe dar sitio a n fichas de ancho W.
    const radio = Math.max(30, (n * (W + 10)) / (2 * Math.PI)) + H / 2;
    const lado = 2 * (radio + H / 2 + MARGEN);
    const fichas = t.filas[0].map((ficha, i): Colocada => {
      const giro = (360 * i) / n;
      const a = ((giro - 90) * Math.PI) / 180;
      return { ficha, pos: [0, i], giro, cx: lado / 2 + radio * Math.cos(a), cy: lado / 2 + radio * Math.sin(a) };
    });
    return { fichas, ancho: lado, alto: lado };
  }
  const columnas = Math.max(...t.filas.map((f) => f.length));
  const fichas = t.filas.flatMap((fila, i) =>
    fila.map((ficha, j): Colocada => ({
      ficha, pos: [i, j], giro: 0,
      cx: MARGEN + W / 2 + j * (W + GAP),
      cy: MARGEN + H / 2 + i * (H + GAP),
    })),
  );
  return {
    fichas,
    ancho: 2 * MARGEN + columnas * W + (columnas - 1) * GAP,
    alto: 2 * MARGEN + t.filas.length * H + (t.filas.length - 1) * GAP,
  };
}

/** Ficha en un espacio de 100 × 200 centrado en (cx, cy). */
function dibujarFicha(ficha: Ficha, cx: number, cy: number, giro = 0, incognita = false): string {
  const r = (n: number) => Math.round(n * 100) / 100;
  const mitad = (v: Mitad, abajo: boolean) =>
    v === null
      ? `<text x="50" y="${abajo ? 150 : 50}" text-anchor="middle" dominant-baseline="central" font-size="60" font-weight="700" font-family="Inter, Arial, sans-serif" fill="#e11d48"${giro ? ` transform="rotate(${r(-giro)} 50 ${abajo ? 150 : 50})"` : ""}>?</text>`
      : getPips(v as PipCount, abajo);
  return `<g transform="translate(${r(cx)} ${r(cy)}) rotate(${r(giro)}) scale(${W / 100}) translate(-50 -100)">
<rect x="2" y="2" width="96" height="196" rx="14" fill="${incognita ? "#fff1f2" : "#ffffff"}" stroke="${incognita ? "#e11d48" : "#94a3b8"}" stroke-width="${incognita ? 5 : 3}"/>
<line x1="10" y1="100" x2="90" y2="100" stroke="${incognita ? "#fda4af" : "#94a3b8"}" stroke-width="3"/>
${mitad(ficha[0], false)}${mitad(ficha[1], true)}</g>`;
}

function describirFicha(f: Ficha): string {
  return esHueco(f) ? "incógnita" : `${f[0]} sobre ${f[1]}`;
}

function describir(t: Tablero): string {
  const forma = { fila: "Fila", matriz: "Matriz", circular: "Círculo", cascada: "Cascada" }[t.forma];
  return `${forma} de dominós. ${t.filas.map((f) => f.map(describirFicha).join(", ")).join("; ")}.`;
}

function cuerpo(t: Tablero, { recorrido, revelar }: OpcionesDibujo) {
  const { fichas, ancho, alto } = colocar(t);
  const dibujos = fichas.map(({ ficha, cx, cy, giro }) =>
    dibujarFicha(esHueco(ficha) && revelar ? revelar : ficha, cx, cy, giro, esHueco(ficha)));
  const numeros = (recorrido ?? []).map(([i, j], orden) => {
    const f = fichas.find((x) => x.pos[0] === i && x.pos[1] === j)!;
    // En círculo el número va sobre el borde exterior; si no, en la esquina.
    const a = ((f.giro - 90) * Math.PI) / 180;
    const [x, y] = t.forma === "circular"
      ? [f.cx + (H / 2) * Math.cos(a), f.cy + (H / 2) * Math.sin(a)]
      : [f.cx - W / 2 + 2, f.cy - H / 2 + 2];
    return `<circle cx="${x}" cy="${y}" r="11" fill="#be123c" stroke="#ffffff" stroke-width="2"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" font-family="Inter, Arial, sans-serif" fill="#ffffff">${orden + 1}</text>`;
  });
  return { ancho, alto, svg: dibujos.join("") + numeros.join("") };
}

const abrir = (ancho: number, alto: number, etiqueta: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(ancho)}" height="${Math.ceil(alto)}" viewBox="0 0 ${Math.ceil(ancho)} ${Math.ceil(alto)}" role="img" aria-label="${etiqueta}">`;

export function renderTablero(t: Tablero, opciones: OpcionesDibujo = {}): string {
  const c = cuerpo(t, opciones);
  return `${abrir(c.ancho, c.alto, describir(t))}${c.svg}</svg>`;
}

export function renderFicha(f: Ficha): string {
  return `${abrir(W + 4, H + 4, `Ficha ${describirFicha(f)}`)}${dibujarFicha(f, W / 2 + 2, H / 2 + 2)}</svg>`;
}

/** Enunciado y opciones en una sola imagen con fondo blanco. */
export function renderPregunta(t: Tablero, opciones: Opcion[]): string {
  const c = cuerpo(t, {});
  const paso = W + 40;
  const anchoOpciones = opciones.length * paso;
  const ancho = Math.max(c.ancho, anchoOpciones + 2 * MARGEN);
  const y0 = c.alto + 12;
  const alto = y0 + 34 + H + MARGEN;
  const ops = opciones.map((o, i) => {
    const cx = ancho / 2 - anchoOpciones / 2 + paso * (i + 0.5);
    return `<text x="${cx}" y="${y0 + 22}" text-anchor="middle" font-size="18" font-weight="700" font-family="Inter, Arial, sans-serif" fill="#111827">${o.letra}</text>${dibujarFicha(o.ficha, cx, y0 + 34 + H / 2)}`;
  });
  return `${abrir(ancho, alto, describir(t))}<rect width="100%" height="100%" fill="#ffffff"/><g transform="translate(${(ancho - c.ancho) / 2} 0)">${c.svg}</g><line x1="${MARGEN}" y1="${y0 - 4}" x2="${ancho - MARGEN}" y2="${y0 - 4}" stroke="#cbd5e1" stroke-dasharray="5 5"/>${ops.join("")}</svg>`;
}
