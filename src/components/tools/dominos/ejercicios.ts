/** Generador de ejercicios de examen: cada uno se valida con el solver antes de mostrarse. */
import {
  buscarReglas, conSigno, esHueco, formatearFicha, formatearTablero, mod7, unaPorFicha,
  type Ficha, type FichaCompleta, type Forma, type Hallazgo, type Tablero,
} from "./estrategias";

export type Dificultad = 1 | 2 | 3;
export const DIFICULTADES: Record<Dificultad, string> = { 1: "Básico", 2: "Intermedio", 3: "Avanzado" };
export const LETRAS = ["A", "B", "C", "D"] as const;

type Azar = () => number;

export interface Caso {
  id: string;
  nombre: string;
  forma: Forma;
  dificultad: Dificultad;
  /** Regla que debe encontrar el solver como la más simple. */
  regla: string;
  /** Slug de la guía en /dominos/patterns/. */
  guia: string;
  construir: (azar: Azar) => FichaCompleta[][];
}

export interface Opcion {
  letra: string;
  ficha: FichaCompleta;
  /** Vacío en la correcta; en las demás, el error que lleva a elegirla. */
  error: string;
}

export interface Ejercicio {
  caso: Caso;
  semilla: number;
  tablero: Tablero;
  notacion: string;
  opciones: Opcion[];
  correcta: string;
  hallazgo: Hallazgo;
}

export interface Filtro {
  forma?: Forma;
  dificultad?: Dificultad;
  caso?: string;
}

/** mulberry32: misma semilla, mismo ejercicio (para poder compartirlo por enlace). */
export function crearAzar(semilla: number): Azar {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const entre = (azar: Azar, min: number, max: number) => min + Math.floor(azar() * (max - min + 1));
const elegir = <T,>(azar: Azar, xs: readonly T[]): T => xs[Math.floor(azar() * xs.length)];
const veces = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const valor = (azar: Azar) => entre(azar, 0, 6);
const ficha = (azar: Azar): FichaCompleta => [valor(azar), valor(azar)];
const sumar = (a: FichaCompleta, b: FichaCompleta, s = 1): FichaCompleta =>
  [mod7(a[0] + s * b[0]), mod7(a[1] + s * b[1])];
const transponer = <T,>(m: T[][]): T[][] => m[0].map((_, j) => m.map((f) => f[j]));
const quizaTranspuesta = <T,>(azar: Azar, m: T[][]) => (azar() < 0.5 ? m : transponer(m));

function salto(azar: Azar, max = 3): FichaCompleta {
  const d = (): number => mod7(entre(azar, -max, max));
  let s: FichaCompleta;
  do s = [d(), d()]; while (!s[0] && !s[1]);
  return s;
}

function serie(inicio: FichaCompleta, n: number, paso: (i: number) => FichaCompleta): FichaCompleta[] {
  const s = [inicio];
  for (let i = 0; i < n - 1; i++) s.push(sumar(s[i], paso(i)));
  return s;
}

const constante = (azar: Azar, n: number, max = 3) => {
  const d = salto(azar, max);
  return serie(ficha(azar), n, () => d);
};

/** Reparte una lectura en los niveles 1-2-3 de una cascada. */
function enNiveles(s: FichaCompleta[], orden: number[]): FichaCompleta[][] {
  const plano: FichaCompleta[] = [];
  orden.forEach((destino, i) => (plano[destino] = s[i]));
  return [plano.slice(0, 1), plano.slice(1, 3), plano.slice(3, 6)];
}

export const CASOS: Caso[] = [
  {
    id: "fila-constante", nombre: "Salto constante", forma: "fila", dificultad: 1,
    regla: "desplazamiento constante", guia: "fraccion",
    construir: (r) => [constante(r, entre(r, 4, 5), 2)],
  },
  {
    id: "fila-bloque", nombre: "Bloque repetido", forma: "fila", dificultad: 1,
    regla: "bloque repetido", guia: "bloque-repetido",
    construir: (r) => {
      const p = entre(r, 2, 3);
      const bloque = veces(p, () => ficha(r));
      return [veces(2 * p + 1, (i) => [...bloque[i % p]] as FichaCompleta)];
    },
  },
  {
    id: "fila-espejo", nombre: "Espejo", forma: "fila", dificultad: 1,
    regla: "bloque repetido", guia: "espejo",
    construir: (r) => {
      const [a, b] = ficha(r);
      return [veces(5, (i): FichaCompleta => (i % 2 ? [b, a] : [a, b]))];
    },
  },
  {
    id: "fila-encadenada", nombre: "Encadenado", forma: "fila", dificultad: 2,
    regla: "encadenado", guia: "encadenado-clasico",
    construir: (r) => {
      const d = mod7(elegir(r, [-3, -2, -1, 1, 2, 3]));
      const b = valor(r);
      return [veces(5, (i): FichaCompleta => [i ? mod7(b + d * (i - 1)) : valor(r), mod7(b + d * i)])];
    },
  },
  {
    id: "fila-continua", nombre: "Lectura continua", forma: "fila", dificultad: 2,
    regla: "lectura continua", guia: "lectura-z",
    // Aditiva de corrido: con salto constante bastaría con mirar cada mitad por separado.
    construir: (r) => {
      const s = [valor(r), valor(r)];
      while (s.length < 8) s.push(mod7(s[s.length - 1] + s[s.length - 2]));
      return [veces(4, (i): FichaCompleta => [s[2 * i], s[2 * i + 1]])];
    },
  },
  {
    id: "fila-alternada", nombre: "Saltos alternados", forma: "fila", dificultad: 2,
    regla: "saltos alternados", guia: "series-alternadas",
    construir: (r) => {
      const d = [salto(r), salto(r)];
      return [serie(ficha(r), 6, (i) => d[i % 2])];
    },
  },
  {
    id: "fila-aditiva", nombre: "Serie aditiva (Fibonacci)", forma: "fila", dificultad: 3,
    regla: "serie aditiva", guia: "serie-aditiva",
    construir: (r) => {
      const s = [ficha(r), ficha(r)];
      while (s.length < 6) s.push(sumar(s[s.length - 1], s[s.length - 2]));
      return [s];
    },
  },
  {
    id: "fila-geometrica", nombre: "Progresión geométrica", forma: "fila", dificultad: 3,
    regla: "progresión geométrica", guia: "progresion-geometrica",
    construir: (r) => {
      const f = [entre(r, 2, 5), entre(r, 2, 5)];
      const s: FichaCompleta[] = [[entre(r, 1, 6), entre(r, 1, 6)]];
      while (s.length < 5) s.push(s[s.length - 1].map((v, k) => mod7(v * f[k])) as FichaCompleta);
      return [s];
    },
  },
  {
    id: "fila-creciente", nombre: "Saltos crecientes", forma: "fila", dificultad: 3,
    regla: "saltos crecientes", guia: "saltos-crecientes",
    construir: (r) => {
      const d = ficha(r);
      const g = [elegir(r, [1, -1]), elegir(r, [1, -1])];
      return [serie(ficha(r), 6, (i) => [mod7(d[0] + g[0] * i), mod7(d[1] + g[1] * i)])];
    },
  },
  {
    id: "fila-intercalada", nombre: "Dos series intercaladas", forma: "fila", dificultad: 3,
    regla: "dos series intercaladas", guia: "series-intercaladas",
    construir: (r) => {
      const [a, b] = [constante(r, 4), constante(r, 4)];
      return [veces(8, (i) => (i % 2 ? b : a)[i >> 1])];
    },
  },
  {
    id: "matriz-constante", nombre: "Salto constante por línea", forma: "matriz", dificultad: 1,
    regla: "desplazamiento constante", guia: "matriz-constante",
    construir: (r) => {
      const d = salto(r, 2);
      return quizaTranspuesta(r, veces(3, () => serie(ficha(r), 3, () => d)));
    },
  },
  {
    id: "matriz-suma", nombre: "Tercera ficha = suma", forma: "matriz", dificultad: 2,
    regla: "operación entre fichas", guia: "operacion-entre-fichas",
    construir: (r) => quizaTranspuesta(r, veces(3, () => {
      const [a, b] = [ficha(r), ficha(r)];
      return [a, b, sumar(a, b)];
    })),
  },
  {
    id: "matriz-resta", nombre: "Tercera ficha = resta", forma: "matriz", dificultad: 2,
    regla: "operación entre fichas", guia: "operacion-entre-fichas",
    construir: (r) => quizaTranspuesta(r, veces(3, () => {
      const [a, b] = [ficha(r), ficha(r)];
      return [a, b, sumar(a, b, -1)];
    })),
  },
  {
    id: "matriz-suma-constante", nombre: "Cada línea suma lo mismo", forma: "matriz", dificultad: 3,
    regla: "suma constante", guia: "suma-por-linea",
    construir: (r) => {
      const total = ficha(r);
      return quizaTranspuesta(r, veces(3, () => {
        const [a, b] = [ficha(r), ficha(r)];
        return [a, b, sumar(sumar(total, a, -1), b, -1)];
      }));
    },
  },
  {
    // Con 7 fichas el salto siempre cierra el círculo (7·d ≡ 0 mod 7): horario y antihorario coinciden.
    id: "circular-constante", nombre: "Vuelta completa", forma: "circular", dificultad: 1,
    regla: "desplazamiento constante", guia: "circular-constante",
    construir: (r) => [constante(r, 7, 2)],
  },
  {
    id: "circular-invertida", nombre: "Opuestas invertidas", forma: "circular", dificultad: 2,
    regla: "fichas opuestas", guia: "fichas-opuestas",
    construir: (r) => {
      const mitad = veces(entre(r, 3, 4), () => ficha(r));
      return [[...mitad, ...mitad.map(([a, b]): FichaCompleta => [b, a])]];
    },
  },
  {
    id: "circular-opuestas", nombre: "Opuestas que suman igual", forma: "circular", dificultad: 3,
    regla: "fichas opuestas", guia: "fichas-opuestas",
    construir: (r) => {
      const total = ficha(r);
      const mitad = veces(entre(r, 3, 4), () => ficha(r));
      return [[...mitad, ...mitad.map((f) => sumar(total, f, -1))]];
    },
  },
  {
    id: "cascada-niveles", nombre: "Nivel por nivel", forma: "cascada", dificultad: 2,
    regla: "desplazamiento constante", guia: "cascada",
    construir: (r) => enNiveles(constante(r, 6), [0, 1, 2, 3, 4, 5]),
  },
  {
    id: "cascada-zigzag", nombre: "En zigzag", forma: "cascada", dificultad: 3,
    regla: "desplazamiento constante", guia: "cascada",
    construir: (r) => enNiveles(constante(r, 6), [0, 2, 1, 3, 4, 5]),
  },
  {
    id: "cascada-columnas", nombre: "Por columnas", forma: "cascada", dificultad: 3,
    regla: "desplazamiento constante", guia: "cascada",
    construir: (r) => enNiveles(constante(r, 6), [0, 1, 3, 2, 4, 5]),
  },
];

export const casosDisponibles = ({ forma, dificultad, caso }: Filtro): Caso[] =>
  CASOS.filter((c) =>
    (!forma || c.forma === forma) && (!dificultad || c.dificultad === dificultad) && (!caso || c.id === caso));

/** Opciones falsas que salen de errores reales, no de fichas al azar. */
function distractores(h: Hallazgo, vecinas: Ficha[], azar: Azar): Omit<Opcion, "letra">[] {
  const [a, b] = h.ficha;
  const out: Omit<Opcion, "letra">[] = [];

  // Valor previo y salto de cada mitad, cuando la regla va por saltos ("+2", "−1").
  const saltos = [0, 1].map((k) => {
    const s = h.series[h.series.length === 2 ? k : 0];
    const i = h.series.length === 2 ? s.huecos[0] : s.huecos[k];
    return i > 0 && /\d/.test(s.enlaces[i - 1]) && !s.enlaces[i - 1].startsWith("×")
      ? { previo: s.valores[i - 1], d: conSigno(s.valores[i] - s.valores[i - 1]) }
      : null;
  });
  const sinBlanco = [a, b].map((v, k) => {
    const s = saltos[k];
    if (!s) return v;
    const t = s.previo + s.d;
    return t > 6 ? v + 1 : t < 0 ? v - 1 : v;
  }) as FichaCompleta;
  if (sinBlanco[0] !== a || sinBlanco[1] !== b) {
    out.push({ ficha: sinBlanco, error: "Al pasar del 6 te saltaste el blanco: después del 6 sigue el 0, no el 1." });
  }
  if (a !== b) out.push({ ficha: [b, a], error: "Los valores son correctos, pero las mitades están invertidas." });
  if (saltos[0]?.d && saltos[1]) {
    out.push({
      ficha: [mod7(saltos[0].previo - saltos[0].d), b],
      error: "La mitad inferior está bien; en la superior aplicaste el salto en sentido contrario.",
    });
  }
  if (saltos[1]?.d && saltos[0]) {
    out.push({
      ficha: [a, mod7(saltos[1].previo - saltos[1].d)],
      error: "La mitad superior está bien; en la inferior aplicaste el salto en sentido contrario.",
    });
  }
  const s = azar() < 0.5 ? 1 : -1;
  out.push(
    { ficha: [a, mod7(b + s)], error: "La mitad superior está bien; la inferior falla por 1." },
    { ficha: [mod7(a - s), b], error: "La mitad inferior está bien; la superior falla por 1." },
  );
  for (const v of vecinas) {
    out.push({ ficha: v as FichaCompleta, error: "Repite una ficha visible, pero la serie no la pide aquí." });
  }
  for (let k = 1; k < 7; k++) {
    out.push({ ficha: [mod7(a + k), mod7(b - k)], error: "Ninguna de las dos mitades cumple la regla." });
  }
  return out;
}

function barajar<T>(xs: T[], azar: Azar): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generarEjercicio(filtro: Filtro, semilla: number): Ejercicio {
  const casos = casosDisponibles(filtro);
  if (casos.length === 0) throw new Error("No hay casos con esos filtros.");
  const caso = elegir(crearAzar(semilla), casos);
  // Azar propio del caso: el enlace {caso, semilla} da el mismo ejercicio sin importar los filtros.
  const azar = crearAzar(semilla ^ 0x9e3779b9);

  for (let intento = 0; intento < 3000; intento++) {
    const completas = caso.construir(azar);
    const distintas = new Set(completas.flat().map(formatearFicha)).size;
    if (distintas < 2) continue;

    // En básico el hueco va al final; después puede estar en cualquier sitio.
    const ultima = completas.length - 1;
    const f = caso.dificultad === 1 ? ultima : entre(azar, 0, ultima);
    const c = caso.dificultad === 1 && caso.forma !== "circular"
      ? completas[f].length - 1
      : entre(azar, 0, completas[f].length - 1);
    const solucion = completas[f][c];
    const tablero: Tablero = {
      forma: caso.forma,
      filas: completas.map((l, i) => l.map((x, j): Ficha => (i === f && j === c ? [null, null] : x))),
    };

    // Solo vale si la regla prevista es la más simple y su ficha es la única en ese nivel.
    const reglas = unaPorFicha(buscarReglas(tablero));
    const [mejor, segunda] = reglas;
    if (!mejor || mejor.regla !== caso.regla || (segunda && segunda.nivel === mejor.nivel)) continue;
    if (formatearFicha(mejor.ficha) !== formatearFicha(solucion)) continue;

    // Una opción falsa no puede cumplir ninguna otra regla, por rebuscada que sea.
    const usadas = new Set(reglas.map((x) => formatearFicha(x.ficha)));
    const falsas = distractores(mejor, tablero.filas.flat().filter((x) => !esHueco(x)), azar).filter((o) => {
      const clave = formatearFicha(o.ficha);
      return !usadas.has(clave) && usadas.add(clave);
    });
    if (falsas.length < LETRAS.length - 1) continue;

    const opciones = barajar([{ ficha: mejor.ficha, error: "" }, ...falsas.slice(0, LETRAS.length - 1)], azar)
      .map((o, i): Opcion => ({ letra: LETRAS[i], ...o }));
    return {
      caso, semilla, tablero, notacion: formatearTablero(tablero), opciones, hallazgo: mejor,
      correcta: opciones.find((o) => !o.error)!.letra,
    };
  }
  throw new Error(`No se pudo generar un ejercicio de «${caso.nombre}».`);
}

export const nuevaSemilla = (): number => Math.floor(Math.random() * 1e9);
