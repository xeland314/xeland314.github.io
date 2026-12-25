/**
 * Series de dominós en notación dXY (X arriba, Y abajo; `?` = mitad desconocida):
 *
 *   d01d12d23d??               fila
 *   d06d15d24/d15d24d33/...    matriz (filas del mismo largo)
 *   circular:d01d12d??         en círculo, horario desde arriba; X = mitad exterior
 *   cascada:d01/d12d23/...     escalonada, un nivel por tramo
 *
 * La regla no se "reconoce": se enumeran familias de reglas, se exige que cada una
 * explique TODAS las fichas visibles con más datos que parámetros libres, y se comparan
 * sus resultados. Después del 6 sigue el blanco (aritmética módulo 7).
 */
export type Mitad = number | null;
export type Ficha = [Mitad, Mitad];
export type FichaCompleta = [number, number];
export type Posicion = [fila: number, columna: number];
export type Forma = "fila" | "matriz" | "circular" | "cascada";

export interface Tablero {
  forma: Forma;
  filas: Ficha[][];
}

/** Una línea de valores para dibujar: qué se lee, qué falta y qué une a cada par. */
export interface Serie {
  nombre: string;
  valores: number[];
  huecos: number[];
  /** Texto entre valores consecutivos ("+2", "×3", "=" ...); vacío si no hay salto. */
  enlaces: string[];
}

export interface Hallazgo {
  ficha: FichaCompleta;
  regla: string;
  detalle: string;
  /** Menor = más simple. */
  nivel: number;
  /** Fichas en el orden en que se leen. */
  recorrido: Posicion[];
  series: Serie[];
  /** La cuenta que da cada mitad: [arriba, abajo]. */
  cuentas: [string, string];
}

export interface Resultado {
  estado: "resuelta" | "por_revisar";
  tablero: Tablero;
  /** De la regla más simple a la más compleja, una por ficha distinta. */
  hallazgos: Hallazgo[];
  respuesta?: string;
  motivo?: string;
}

export const FORMAS: Forma[] = ["fila", "matriz", "circular", "cascada"];

export const mod7 = (n: number): number => ((n % 7) + 7) % 7;
export const esHueco = (f: Ficha): boolean => f[0] === null || f[1] === null;
export const formatearFicha = (f: Ficha): string => `d${f[0] ?? "?"}${f[1] ?? "?"}`;
export const mismaFicha = (a: Ficha, b: Ficha): boolean => a[0] === b[0] && a[1] === b[1];

export function formatearTablero(t: Tablero): string {
  const cuerpo = t.filas.map((f) => f.map(formatearFicha).join("")).join("/");
  return t.forma === "circular" || t.forma === "cascada" ? `${t.forma}:${cuerpo}` : cuerpo;
}

/** Parsea la notación. Rechaza lo que no entiende en vez de ignorarlo. */
export function leerTablero(texto: string): Tablero {
  let t = texto.replace(/\s+/g, "").toLowerCase();
  let forma: Forma | "" = "";
  if (t.includes(":")) {
    const corte = t.indexOf(":");
    const nombre = t.slice(0, corte);
    if (!FORMAS.includes(nombre as Forma)) {
      throw new Error(`Forma desconocida: «${nombre}». Usa ${FORMAS.join(", ")}.`);
    }
    forma = nombre as Forma;
    t = t.slice(corte + 1);
  }
  const filas = t.split("/").filter(Boolean).map((tramo) => {
    if (tramo.replace(/d[0-6?]{2}/g, "")) {
      throw new Error(`No entiendo «${tramo}»: se esperaban fichas dXY con X e Y de 0 a 6, o «?».`);
    }
    return [...tramo.matchAll(/d([0-6?])([0-6?])/g)].map(
      (m) => [m[1], m[2]].map((v) => (v === "?" ? null : Number(v))) as Ficha,
    );
  });
  if (filas.length === 0) throw new Error("Escribe al menos una ficha, por ejemplo d01.");
  const parejas = filas.every((f) => f.length === filas[0].length);
  if (!forma) forma = filas.length === 1 ? "fila" : parejas ? "matriz" : "cascada";
  if (forma === "matriz" && !parejas) {
    throw new Error("Una matriz necesita filas del mismo largo; si es escalonada, usa «cascada:».");
  }
  if ((forma === "fila" || forma === "circular") && filas.length !== 1) {
    throw new Error(`La forma ${forma} lleva un solo tramo, sin «/».`);
  }
  return { forma, filas };
}

// --- Textos de las cuentas --------------------------------------------------------------

/** Salto con signo, por el camino corto: 5 se lee como −2. */
export const conSigno = (d: number): number => (mod7(d) <= 3 ? mod7(d) : mod7(d) - 7);
const mas = (d: number): string => {
  const s = conSigno(d);
  return s >= 0 ? `+${s}` : `−${-s}`;
};
const num = (n: number): string => (n < 0 ? `−${-n}` : String(n));
const cambia = (d: number): string => (d ? `cambia ${mas(d)}` : "no cambia");

/** "5 + 3 = 8 → 8 − 7 = 1": deja a la vista el paso módulo 7. */
function cuenta(expresion: string, total: number): string {
  const r = mod7(total);
  if (r === total) return `${expresion} = ${r}`;
  const ajuste = Math.abs(total - r);
  return `${expresion} = ${num(total)} → ${num(total)} ${total > r ? "−" : "+"} ${ajuste} = ${r}`;
}

function cuentaSalto(desde: number, salto: number): string {
  const s = conSigno(salto);
  return cuenta(`${desde} ${s < 0 ? "−" : "+"} ${Math.abs(s)}`, desde + s);
}

// --- Familias de reglas sobre una serie de valores ---------------------------------------

type Tipo = "salto" | "suma" | "factor";
interface Modelo {
  detalle: string;
  valores: number[];
  tipo: Tipo;
  factor?: number;
}
interface Familia {
  nombre: string;
  /** Valores que la regla fija por sí sola: hay que ver más que esto para que ajustar pruebe algo. */
  libres: number;
  generar: (n: number) => Modelo[];
}

const rango = (desde: number, hasta: number) =>
  Array.from({ length: hasta - desde }, (_, i) => desde + i);
const R7 = rango(0, 7);

function acumular(inicio: number, n: number, salto: (i: number) => number): number[] {
  const s = [inicio];
  for (let i = 0; i < n - 1; i++) s.push(mod7(s[i] + salto(i)));
  return s;
}

const CONSTANTE: Familia = {
  nombre: "desplazamiento constante",
  libres: 2,
  generar: (n) =>
    R7.flatMap((a) =>
      R7.map((d): Modelo => ({ detalle: cambia(d), valores: acumular(a, n, () => d), tipo: "salto" })),
    ),
};

/** De la más simple a la más compleja: el orden decide el nivel. */
const FAMILIAS: Familia[] = [
  CONSTANTE,
  {
    nombre: "saltos alternados",
    libres: 3,
    generar: (n) =>
      R7.flatMap((a) =>
        R7.flatMap((d) =>
          R7.filter((e) => e !== d).map((e): Modelo => ({
            detalle: `alterna ${mas(d)} y ${mas(e)}`,
            valores: acumular(a, n, (i) => (i % 2 === 0 ? d : e)),
            tipo: "salto",
          })),
        ),
      ),
  },
  {
    nombre: "serie aditiva",
    libres: 2,
    generar: (n) =>
      R7.flatMap((a) =>
        R7.map((b): Modelo => {
          const s = [a, b];
          while (s.length < n) s.push(mod7(s[s.length - 1] + s[s.length - 2]));
          return { detalle: "es la suma de los dos valores anteriores", valores: s.slice(0, n), tipo: "suma" };
        }),
      ),
  },
  {
    nombre: "progresión geométrica",
    libres: 2,
    generar: (n) =>
      rango(1, 7).flatMap((a) =>
        rango(2, 6).map((f): Modelo => {
          const s = [a];
          while (s.length < n) s.push(mod7(s[s.length - 1] * f));
          return { detalle: `se multiplica por ${f}`, valores: s, tipo: "factor", factor: f };
        }),
      ),
  },
  {
    nombre: "saltos crecientes",
    libres: 3,
    generar: (n) =>
      R7.flatMap((a) =>
        R7.flatMap((d) =>
          [1, -1].map((r): Modelo => ({
            detalle: `empieza saltando ${mas(d)} y el salto ${r === 1 ? "crece" : "baja"} de 1 en 1`,
            valores: acumular(a, n, (i) => d + r * i),
            tipo: "salto",
          })),
        ),
      ),
  },
];

function ajustes(serie: Mitad[], familia: Familia, libres = familia.libres): Modelo[] {
  if (serie.filter((v) => v !== null).length <= libres) return [];
  return familia
    .generar(serie.length)
    .filter((m) => serie.every((v, i) => v === null || v === m.valores[i]));
}

/** La serie completada si se repite cada p posiciones y la repetición se ve al menos p veces. */
function periodica(serie: Mitad[], p: number): number[] | null {
  const clases: (number | null)[] = Array(p).fill(null);
  let vistos = 0;
  for (const [i, v] of serie.entries()) {
    if (v === null) continue;
    if (clases[i % p] === null) clases[i % p] = v;
    else if (clases[i % p] === v) vistos++;
    else return null;
  }
  if (vistos < p || clases.includes(null)) return null;
  return serie.map((_, i) => clases[i % p]!);
}

function enlacesDe(m: Modelo): string[] {
  return m.valores.slice(1).map((v, i) =>
    m.tipo === "salto" ? mas(v - m.valores[i]) : m.tipo === "factor" ? `×${m.factor}` : "",
  );
}

function cuentaDe(m: Modelo, h: number): string {
  const v = m.valores;
  if (m.tipo === "suma") {
    return h >= 2
      ? cuenta(`${v[h - 2]} + ${v[h - 1]}`, v[h - 2] + v[h - 1])
      : cuenta(`${v[h + 2]} − ${v[h + 1]}`, v[h + 2] - v[h + 1]);
  }
  if (m.tipo === "factor") {
    return h > 0
      ? cuenta(`${v[h - 1]} × ${m.factor}`, v[h - 1] * m.factor!)
      : `es ${v[0]}, porque ${cuenta(`${v[0]} × ${m.factor}`, v[0] * m.factor!)}`;
  }
  return h > 0 ? cuentaSalto(v[h - 1], v[h] - v[h - 1]) : cuentaSalto(v[1], v[0] - v[1]);
}

const NOMBRES = ["Mitad superior", "Mitad inferior"] as const;

// --- Lecturas ----------------------------------------------------------------------------

interface Lectura {
  fichas: Ficha[];
  recorrido: Posicion[];
  /** Índice del hueco dentro de la lectura. */
  h: number;
  nombre: string;
  nivel: number;
}

function porMitades({ fichas, recorrido, h, nombre, nivel }: Lectura): Hallazgo[] {
  const mitades = [fichas.map((f) => f[0]), fichas.map((f) => f[1])];
  const out: Hallazgo[] = [];

  const agregar = (
    a: Modelo, b: Modelo, i: number, pos: Posicion[], regla: string, lectura: string, n: number,
  ) =>
    out.push({
      ficha: [a.valores[i], b.valores[i]],
      regla,
      detalle: `${lectura}: la mitad superior ${a.detalle} y la inferior ${b.detalle}`,
      nivel: n,
      recorrido: pos,
      series: [a, b].map((m, k) => ({
        nombre: NOMBRES[k], valores: m.valores, huecos: [i], enlaces: enlacesDe(m),
      })),
      cuentas: [cuentaDe(a, i), cuentaDe(b, i)],
    });

  FAMILIAS.forEach((familia, k) => {
    const [arriba, abajo] = mitades.map((m) => ajustes(m, familia));
    for (const a of arriba) {
      for (const b of abajo) agregar(a, b, h, recorrido, familia.nombre, nombre, nivel + k);
    }
  });

  for (let p = 2; p <= Math.floor(fichas.length / 2); p++) {
    const [a, b] = mitades.map((m) => periodica(m, p));
    if (!a || !b) continue;
    const espejo = p === 2 && a[0] === b[1] && a[1] === b[0];
    const ref = h >= p ? h - p : h + p;
    out.push({
      ficha: [a[h], b[h]],
      regla: "bloque repetido",
      detalle: espejo
        ? `${nombre}: cada ficha es la anterior con las mitades invertidas`
        : `${nombre}: las fichas se repiten cada ${p}`,
      // Con periodo 2 también encaja "alterna +d y −d", pero la repetición se explica mejor.
      nivel: nivel + (p === 2 ? 0.5 : 1),
      recorrido,
      series: [a, b].map((valores, k) => ({
        nombre: NOMBRES[k], valores, huecos: [h], enlaces: valores.slice(1).map(() => ""),
      })),
      cuentas: [`se repite el ${a[ref]} de la ficha ${ref + 1}`, `se repite el ${b[ref]} de la ficha ${ref + 1}`],
    });
    break;
  }

  // Dos series intercaladas: posiciones pares por un lado, impares por otro.
  const paridad = <T,>(xs: T[], r: number) => xs.filter((_, i) => i % 2 === r);
  const [pa, pb] = mitades.map((m) =>
    ajustes(paridad(m, 1 - (h % 2)), CONSTANTE, 1).length ? ajustes(paridad(m, h % 2), CONSTANTE) : [],
  );
  for (const a of pa) {
    for (const b of pb) {
      agregar(a, b, Math.floor(h / 2), paridad(recorrido, h % 2), "dos series intercaladas",
        `${nombre}, saltando una ficha`, nivel + 5);
    }
  }
  return out;
}

/** La mitad inferior de una ficha pasa a ser la superior de la siguiente. */
function encadenada({ fichas, recorrido, h, nombre, nivel }: Lectura): Hallazgo[] {
  if (h === 0) return [];
  const abajo = fichas.map((f) => f[1]);
  return ajustes(abajo, CONSTANTE).flatMap((m) => {
    const enlaza = fichas.every((f, i) => i === 0 || f[0] === null || f[0] === m.valores[i - 1]);
    const primera = fichas[0][0];
    if (!enlaza || primera === null) return [];
    const arriba = [primera, ...m.valores.slice(0, -1)];
    return [{
      ficha: [arriba[h], m.valores[h]],
      regla: "encadenado",
      detalle: `${nombre}: la mitad inferior pasa a ser la superior de la siguiente, y la nueva inferior ${m.detalle}`,
      nivel: nivel + 2,
      recorrido,
      series: [
        { nombre: NOMBRES[0], valores: arriba, huecos: [h], enlaces: arriba.slice(1).map(() => "") },
        { nombre: NOMBRES[1], valores: m.valores, huecos: [h], enlaces: enlacesDe(m) },
      ],
      cuentas: [`es el ${m.valores[h - 1]} de abajo de la ficha anterior`, cuentaDe(m, h)],
    } satisfies Hallazgo];
  });
}

/** Las mitades leídas de corrido (arriba, abajo, arriba, ...) forman una sola serie. */
function culebra({ fichas, recorrido, h, nombre, nivel }: Lectura): Hallazgo[] {
  const plana = fichas.flat();
  return FAMILIAS.slice(0, 3).flatMap((familia) =>
    ajustes(plana, familia).map((m): Hallazgo => ({
      ficha: [m.valores[2 * h], m.valores[2 * h + 1]],
      regla: "lectura continua",
      detalle: `${nombre}, mitad por mitad (arriba, abajo, arriba...): el valor ${m.detalle}`,
      nivel,
      recorrido,
      series: [{ nombre: "Todas las mitades de corrido", valores: m.valores, huecos: [2 * h, 2 * h + 1], enlaces: enlacesDe(m) }],
      cuentas: [cuentaDe(m, 2 * h), cuentaDe(m, 2 * h + 1)],
    })),
  );
}

const leerSerie = (l: Lectura): Hallazgo[] => [
  ...porMitades(l),
  ...culebra({ ...l, nivel: l.nivel + 1 }),
  ...encadenada(l),
];

function enMatriz(filas: Ficha[][], f: number, c: number): Hallazgo[] {
  const columnas = filas[0].map((_, j) => filas.map((fila) => fila[j]));
  const out: Hallazgo[] = [];

  for (const [nombre, lineas, i, j] of [["fila", filas, f, c], ["columna", columnas, c, f]] as const) {
    const n = lineas[0].length;
    if (n < 3 || lineas.length < 2) continue;
    const otras = lineas.filter((_, k) => k !== i);
    const linea = lineas[i];
    if (otras.some((l) => l.some(esHueco))) continue;
    const conocidos = rango(0, n).filter((k) => k !== j && !esHueco(linea[k]));
    if (conocidos.length === 0) continue;
    const recorrido = rango(0, n).map((k): Posicion => (nombre === "fila" ? [i, k] : [k, i]));

    const agregar = (
      ficha: FichaCompleta, regla: string, detalle: string, nivel: number,
      enlaces: (valores: number[]) => string[], cuentas: [string, string],
    ) =>
      out.push({
        ficha, regla, detalle, nivel, recorrido, cuentas,
        series: NOMBRES.map((nom, m) => {
          const valores = linea.map((x, k) => (k === j ? ficha[m] : x[m]!));
          return { nombre: `${nom} de la ${nombre} ${i + 1}`, valores, huecos: [j], enlaces: enlaces(valores) };
        }),
      });

    // Mismo salto en todas las líneas
    const saltos = [0, 1].map((m) =>
      R7.filter((d) =>
        lineas.every((l) => {
          const bases = l.flatMap((x, k) => (x[m] === null ? [] : [mod7(x[m]! - d * k)]));
          return new Set(bases).size <= 1;
        }),
      ),
    );
    const k0 = conocidos[0];
    for (const da of saltos[0]) {
      for (const db of saltos[1]) {
        const ficha = [da, db].map((d, m) => mod7(linea[k0][m]! + d * (j - k0))) as FichaCompleta;
        const cuentas = [da, db].map((d, m) => {
          const vecino = j > 0 ? j - 1 : 1;
          return cuentaSalto(mod7(ficha[m] + d * (vecino - j)), d * (j - vecino));
        }) as [string, string];
        agregar(ficha, "desplazamiento constante",
          `en cada ${nombre} la mitad superior ${cambia(da)} y la inferior ${cambia(db)}`, 0,
          (v) => v.slice(1).map((x, k) => mas(x - v[k])), cuentas);
      }
    }

    if (n !== 3 || conocidos.length !== 2) continue;

    // Tercera ficha = operación entre las dos primeras
    for (const s of [1, -1]) {
      const vale = otras.every((l) => [0, 1].every((m) => mod7(l[0][m]! + s * l[1][m]! - l[2][m]!) === 0));
      if (!vale) continue;
      const calculo = [0, 1].map((m): [string, number] => {
        const [a, b, z] = linea.map((x) => x[m]!);
        if (j === 2) return [`${a} ${s > 0 ? "+" : "−"} ${b}`, a + s * b];
        if (j === 1) return s > 0 ? [`${z} − ${a}`, z - a] : [`${a} − ${z}`, a - z];
        return [`${z} ${s > 0 ? "−" : "+"} ${b}`, z - s * b];
      });
      agregar(calculo.map((x) => mod7(x[1])) as FichaCompleta, "operación entre fichas",
        `en cada ${nombre} la tercera ficha es la ${s > 0 ? "suma" : "resta"} de las dos primeras, mitad con mitad`,
        2, () => [s > 0 ? "+" : "−", "="], calculo.map((x) => cuenta(...x)) as [string, string]);
    }

    // Cada línea suma lo mismo
    const sumas = [0, 1].map((m) => new Set(otras.map((l) => mod7(l.reduce((t, x) => t + x[m]!, 0)))));
    if (otras.length >= 2 && sumas.every((s) => s.size === 1)) {
      const calculo = sumas.map((s, m): [string, number] => {
        const total = [...s][0];
        const [x, y] = conocidos.map((k) => linea[k][m]!);
        return [`${total} − ${x} − ${y}`, total - x - y];
      });
      const totales = sumas.map((s) => [...s][0]);
      agregar(calculo.map((x) => mod7(x[1])) as FichaCompleta, "suma constante",
        `cada ${nombre} suma lo mismo: ${totales[0]} arriba y ${totales[1]} abajo, contando módulo 7`,
        3, () => ["+", "+"], calculo.map((x) => cuenta(...x)) as [string, string]);
    }
  }
  return out;
}

function enCirculo(fichas: Ficha[], h: number): Hallazgo[] {
  const n = fichas.length;
  const out: Hallazgo[] = [];
  const pos = (i: number): Posicion => [0, i];

  for (const [sentido, paso] of [["horario", 1], ["antihorario", -1]] as const) {
    // Con el hueco al final, todas las visibles quedan seguidas: es la lectura más exigente.
    const orden = rango(0, n).map((k) => (h + paso * (k + 1) + n * (k + 1)) % n);
    out.push(...leerSerie({
      fichas: orden.map((i) => fichas[i]), recorrido: orden.map(pos), h: n - 1,
      nombre: `en sentido ${sentido}`, nivel: 0,
    }));
    for (let corte = 1; corte < n - 1; corte++) {
      const o = [...orden.slice(corte), ...orden.slice(0, corte)];
      out.push(...leerSerie({
        fichas: o.map((i) => fichas[i]), recorrido: o.map(pos), h: o.indexOf(h),
        nombre: `en sentido ${sentido}, empezando en la posición ${o[0] + 1}`, nivel: 7,
      }));
    }
  }

  if (n % 2 === 0 && n >= 6) {
    const m = n / 2;
    const contraria = (h + m) % n;
    const frente = fichas[contraria];
    const pares = rango(0, m).filter((i) => i !== h % m).map((i) => [fichas[i], fichas[i + m]]);
    if (!esHueco(frente) && !pares.flat().some(esHueco)) {
      const [x, y] = frente as FichaCompleta;
      const base = { regla: "fichas opuestas", nivel: 1, recorrido: [pos(contraria), pos(h)] };
      const sumas = [0, 1].map((k) => new Set(pares.map(([a, b]) => mod7(a[k]! + b[k]!))));
      if (sumas.every((s) => s.size === 1)) {
        const [sa, sb] = sumas.map((s) => [...s][0]);
        const ficha: FichaCompleta = [mod7(sa - x), mod7(sb - y)];
        out.push({
          ...base, ficha,
          detalle: `las fichas enfrentadas suman lo mismo: ${sa} en la mitad superior y ${sb} en la inferior, contando módulo 7`,
          series: [x, y].map((v, k) => ({
            nombre: `${NOMBRES[k]} + la de enfrente = ${[sa, sb][k]}`, valores: [v, ficha[k]], huecos: [1], enlaces: ["+"],
          })),
          cuentas: [cuenta(`${sa} − ${x}`, sa - x), cuenta(`${sb} − ${y}`, sb - y)],
        });
      }
      if (pares.every(([a, b]) => a[0] === b[1] && a[1] === b[0])) {
        out.push({
          ...base, ficha: [y, x],
          detalle: "cada ficha es la de enfrente con las mitades invertidas",
          series: NOMBRES.map((nombre, k) => ({
            nombre, valores: k ? [y, x] : [x, y], huecos: [1], enlaces: ["⇄"],
          })),
          cuentas: [`es el ${y} de abajo de la ficha de enfrente`, `es el ${x} de arriba de la ficha de enfrente`],
        });
      }
    }
  }
  return out;
}

function enCascada(filas: Ficha[][], hueco: Posicion): Hallazgo[] {
  const niveles = filas.map((l, i) => l.map((_, j): Posicion => [i, j]));
  const lecturas: [string, Posicion[]][] = [
    ["nivel por nivel", niveles.flat()],
    ["en zigzag por niveles", niveles.flatMap((l, i) => (i % 2 ? [...l].reverse() : l))],
    ["por columnas", niveles.flat().sort((a, b) => a[1] - b[1] || a[0] - b[0])],
    ["por el borde izquierdo", niveles.map((l) => l[0])],
    ["por el borde derecho", niveles.map((l) => l[l.length - 1])],
  ];
  const vistas = new Set<string>();
  return lecturas.flatMap(([nombre, recorrido], nivel) => {
    const h = recorrido.findIndex((p) => p[0] === hueco[0] && p[1] === hueco[1]);
    const clave = recorrido.join("|");
    if (h < 0 || vistas.has(clave)) return [];
    vistas.add(clave);
    return leerSerie({ fichas: recorrido.map(([i, j]) => filas[i][j]), recorrido, h, nombre, nivel });
  });
}

// --- API ---------------------------------------------------------------------------------

export function posicionHueco(t: Tablero): Posicion {
  const huecos = t.filas.flatMap((l, i) => l.flatMap((f, j): Posicion[] => (esHueco(f) ? [[i, j]] : [])));
  if (huecos.length !== 1) {
    throw new Error(`Marca exactamente una ficha incógnita con d??; ahora hay ${huecos.length}.`);
  }
  return huecos[0];
}

/** Todas las reglas que explican el tablero, de la más simple a la más compleja. */
export function buscarReglas(t: Tablero): Hallazgo[] {
  const [f, c] = posicionHueco(t);
  const todos =
    t.forma === "matriz" ? enMatriz(t.filas, f, c)
    : t.forma === "circular" ? enCirculo(t.filas[0], c)
    : t.forma === "cascada" ? enCascada(t.filas, [f, c])
    : leerSerie({
        fichas: t.filas[0], recorrido: t.filas[0].map((_, j): Posicion => [0, j]), h: c,
        nombre: "de izquierda a derecha", nivel: 0,
      });
  const visible = t.filas[f][c];
  return todos
    .filter((x) => visible.every((v, k) => v === null || v === x.ficha[k]))
    .sort((a, b) => a.nivel - b.nivel);
}

/** La regla más simple para cada ficha distinta. */
export function unaPorFicha(hallazgos: Hallazgo[]): Hallazgo[] {
  const vistas = new Set<string>();
  return hallazgos.filter((x) => {
    const clave = formatearFicha(x.ficha);
    return !vistas.has(clave) && vistas.add(clave);
  });
}

/** Si no hay una única respuesta más simple, no se adivina: queda "por_revisar". */
export function resolver(notacion: string): Resultado {
  const tablero = leerTablero(notacion);
  if (!tablero.filas.flat().some(esHueco)) {
    if (tablero.forma !== "fila") throw new Error("Marca la ficha incógnita con d??.");
    tablero.filas[0].push([null, null]); // sin incógnita, se predice la siguiente
  }
  const hallazgos = unaPorFicha(buscarReglas(tablero));
  if (hallazgos.length === 0) {
    return {
      estado: "por_revisar", tablero, hallazgos,
      motivo: "Ninguna regla conocida explica todas las fichas. Agrega más fichas o revisa los valores.",
    };
  }
  if (hallazgos[1]?.nivel === hallazgos[0].nivel) {
    return {
      estado: "por_revisar", tablero, hallazgos,
      motivo: "Hay varias reglas igual de simples que dan fichas distintas: el ejercicio es ambiguo.",
    };
  }
  return { estado: "resuelta", tablero, hallazgos, respuesta: formatearFicha(hallazgos[0].ficha) };
}
