/** Guía de estrategias de /dominos/patterns/. Cada ejemplo lo resuelve el solver al compilar. */
import type { Forma } from "./estrategias";

export interface Estrategia {
  id: string;
  nombre: string;
  forma: Forma;
  desc: string;
  formula: string;
  /** Tablero de ejemplo con la incógnita marcada. */
  ejemplo: string;
  /** Cómo reconocerla en el examen. */
  pista: string;
  notas?: { titulo: string; texto: string }[];
  /** Caso de práctica (ejercicios.ts) que la entrena, si existe. */
  practica?: string;
}

export const ESTRATEGIAS: Estrategia[] = [
  {
    id: "fraccion", nombre: "Salto independiente", forma: "fila", practica: "fila-constante",
    desc: "Cada mitad avanza con su propio salto fijo, como si la ficha fuera una fracción con dos series separadas.",
    formula: "arriba(n+1) = arriba(n) + Δa · abajo(n+1) = abajo(n) + Δb (mod 7)",
    ejemplo: "d12d35d51d04d??",
    pista: "Tapa la mitad inferior y lee solo la de arriba. Luego haz lo contrario. Es lo primero que conviene probar siempre.",
  },
  {
    id: "suma-constante", nombre: "Suma constante", forma: "fila", practica: "fila-constante",
    desc: "Las dos mitades cambian con el mismo salto en cada paso. Si el salto es negativo, la serie va restando.",
    formula: "arriba(n+1) = arriba(n) + δ · abajo(n+1) = abajo(n) + δ (mod 7)",
    ejemplo: "d65d43d21d06d??",
    pista: "La diferencia entre las dos mitades no cambia nunca (módulo 7).",
    notas: [{ titulo: "Resta directa", texto: "Con δ = −2: [6,6] → [4,4] → [2,2] → [0,0]. Restar 2 es lo mismo que sumar 5: elige siempre el camino corto." }],
  },
  {
    id: "espejo", nombre: "Espejo", forma: "fila", practica: "fila-espejo",
    desc: "Cada ficha es la anterior con las mitades invertidas.",
    formula: "arriba(n+1) = abajo(n) · abajo(n+1) = arriba(n)",
    ejemplo: "d16d61d16d61d??",
    pista: "Solo aparecen dos fichas en toda la serie, y una es la otra al revés.",
  },
  {
    id: "bloque-repetido", nombre: "Bloque repetido", forma: "fila", practica: "fila-bloque",
    desc: "Un grupo de fichas se repite completo, una y otra vez.",
    formula: "ficha(n+p) = ficha(n), con periodo p",
    ejemplo: "d14d30d52d14d30d52d??",
    pista: "Busca una ficha idéntica a la primera: la distancia entre ambas es el periodo.",
  },
  {
    id: "encadenado-clasico", nombre: "Encadenado", forma: "fila", practica: "fila-encadenada",
    desc: "Como en el juego real: la mitad inferior de una ficha pasa a ser la superior de la siguiente, y la nueva inferior avanza +1.",
    formula: "arriba(n+1) = abajo(n) · abajo(n+1) = abajo(n) + 1 (mod 7)",
    ejemplo: "d02d23d34d45d??",
    pista: "Compara en diagonal: el valor de abajo reaparece arriba en la ficha siguiente.",
  },
  {
    id: "lectura-z", nombre: "Lectura en Z", forma: "fila", practica: "fila-continua",
    desc: "Los valores se leen en diagonal o de corrido (arriba, abajo, arriba...) y forman una sola serie en lugar de dos.",
    formula: "v₁ v₂ v₃ v₄ ... con vₖ = arriba o abajo, por turnos",
    ejemplo: "d11d23d51d60d??",
    pista: "Si las mitades por separado no muestran regla, escribe todos los números en una sola línea.",
    notas: [{ titulo: "En el ejemplo", texto: "De corrido se lee 1, 1, 2, 3, 5, 1, 6, 0: cada valor es la suma de los dos anteriores. Por mitades no se ve nada tan simple." }],
  },
  {
    id: "series-alternadas", nombre: "Saltos alternados", forma: "fila", practica: "fila-alternada",
    desc: "Se turnan dos saltos distintos: uno en los pasos impares y otro en los pares.",
    formula: "salto = Δa, Δb, Δa, Δb, ... (mod 7)",
    ejemplo: "d11d32d21d42d31d??",
    pista: "Anota los saltos entre fichas vecinas. Si van dos que se repiten por turnos, es esta.",
    notas: [{ titulo: "Caso particular", texto: "Con Δa = 2 y Δb = 0 la serie avanza y descansa: [1,1] → [3,3] → [3,3] → [5,5] → [5,5]." }],
  },
  {
    id: "series-intercaladas", nombre: "Series intercaladas", forma: "fila", practica: "fila-intercalada",
    desc: "Dos series independientes comparten la fila: una ocupa las posiciones impares y la otra las pares.",
    formula: "ficha(n+2) = ficha(n) + Δ, con un Δ para cada serie",
    ejemplo: "d01d56d13d44d25d32d??",
    pista: "Filas largas (7 fichas o más) son una señal. Lee saltando una ficha.",
  },
  {
    id: "operacion-interna", nombre: "Operación interna", forma: "fila",
    desc: "Lo que avanza con un salto fijo es la suma de puntos de la ficha, mientras la mitad superior sube de 1 en 1.",
    formula: "arriba(n) + abajo(n) = S + n·δ (mod 7)",
    ejemplo: "d02d13d24d35d??",
    pista: "Suma los puntos de cada ficha: 2, 4, 6, 8... La suma avanza de forma regular.",
  },
  {
    id: "saltos-crecientes", nombre: "Saltos crecientes", forma: "fila", practica: "fila-creciente",
    desc: "El salto no es fijo: crece o baja de 1 en 1 a cada paso.",
    formula: "salto(n+1) = salto(n) ± 1 · serie: +1, +2, +3, +4 ... (mod 7)",
    ejemplo: "d06d15d33d60d33d??",
    pista: "Escribe los saltos como una segunda serie: si esa serie es regular, ya la tienes.",
  },
  {
    id: "serie-aditiva", nombre: "Serie aditiva", forma: "fila", practica: "fila-aditiva",
    desc: "Cada ficha es la suma de las dos anteriores, mitad con mitad. Es la sucesión de Fibonacci módulo 7.",
    formula: "ficha(n) = ficha(n−1) + ficha(n−2) (mod 7)",
    ejemplo: "d11d12d23d35d??",
    pista: "Los saltos parecen no tener orden, pero coinciden con los valores de la propia serie.",
  },
  {
    id: "progresion-geometrica", nombre: "Progresión geométrica", forma: "fila", practica: "fila-geometrica",
    desc: "Los valores se multiplican por un factor constante.",
    formula: "arriba(n+1) = arriba(n) × f · abajo(n+1) = abajo(n) × f (mod 7)",
    ejemplo: "d13d26d45d??",
    pista: "El blanco delata: 0 por cualquier número sigue siendo 0, así que en una mitad que cambia nunca aparece.",
  },
  {
    id: "inversion-polar", nombre: "Complemento a 6", forma: "fila",
    desc: "Cada valor se reemplaza por lo que le falta para llegar a 6.",
    formula: "arriba(n+1) = 6 − arriba(n) · abajo(n+1) = 6 − abajo(n)",
    ejemplo: "d14d52d14d52d??",
    pista: "Dos fichas vecinas suman 6 arriba y 6 abajo. Se resuelve igual que un bloque de dos.",
  },
  {
    id: "matriz-constante", nombre: "Matriz con salto fijo", forma: "matriz", practica: "matriz-constante",
    desc: "En cada fila (o columna) las fichas avanzan con el mismo salto, aunque cada una empiece en un valor distinto.",
    formula: "ficha(i, j+1) = ficha(i, j) + Δ (mod 7), igual en toda fila i",
    ejemplo: "d06d15d24/d15d24d33/d24d33d??",
    pista: "Comprueba la regla en las líneas completas antes de aplicarla a la que tiene el hueco.",
  },
  {
    id: "operacion-entre-fichas", nombre: "Operación entre fichas", forma: "matriz", practica: "matriz-suma",
    desc: "La tercera ficha de cada fila o columna es la suma (o la resta) de las dos primeras, mitad con mitad.",
    formula: "ficha₃ = ficha₁ ± ficha₂ (mod 7)",
    ejemplo: "d12d23d35/d31d12d43/d22d14d??",
    pista: "En matrices de 3 × 3, prueba primero la suma en horizontal y después en vertical.",
  },
  {
    id: "suma-por-linea", nombre: "Suma por línea", forma: "matriz", practica: "matriz-suma-constante",
    desc: "Cada fila o columna suma siempre lo mismo en cada mitad. Funciona como un cuadrado mágico, pero módulo 7 y en una sola dirección.",
    formula: "ficha₁ + ficha₂ + ficha₃ = S (mod 7)",
    ejemplo: "d12d30d22/d54d01d16/d43d06d??",
    pista: "Suma las líneas completas y resta 7 hasta quedar entre 0 y 6. Si coinciden, esa es S.",
  },
  {
    id: "circular-constante", nombre: "Vuelta completa", forma: "circular", practica: "circular-constante",
    desc: "Las fichas forman un círculo y el salto es constante al dar la vuelta. La mitad superior es la exterior.",
    formula: "ficha(n+1) = ficha(n) + Δ, y al cerrar: 7·Δ = 0 (mod 7)",
    ejemplo: "circular:d01d12d23d34d45d56d??",
    pista: "Con 7 fichas el círculo siempre cierra: puedes contar en horario o antihorario y comprobar que coinciden.",
    notas: [{ titulo: "¿Por qué 7?", texto: "Con 6 fichas y salto +1, en horario falta [5,6] y en antihorario [6,0]: hay dos respuestas válidas. Por eso el generador de ejercicios usa 7." }],
  },
  {
    id: "fichas-opuestas", nombre: "Fichas opuestas", forma: "circular", practica: "circular-opuestas",
    desc: "La regla no está entre vecinas sino entre fichas enfrentadas: suman lo mismo o son una la inversa de la otra.",
    formula: "ficha(i) + ficha(i + n/2) = S (mod 7), o bien invertidas",
    ejemplo: "circular:d12d30d45d54d36d??",
    pista: "Si el círculo tiene un número par de fichas, mira al otro lado antes que a la de al lado.",
  },
  {
    id: "cascada", nombre: "Cascada", forma: "cascada", practica: "cascada-niveles",
    desc: "Las fichas bajan en escalera y hay que descubrir en qué orden se leen: por niveles, en zigzag, por columnas o por el borde.",
    formula: "Una serie conocida, leída sobre un recorrido distinto",
    ejemplo: "cascada:d01/d23d12/d34d45d??",
    pista: "Localiza la ficha que sigue a la primera: su posición te dice hacia dónde va el recorrido.",
  },
];

/** Regla del solver → guía que la explica. */
export const GUIA_POR_REGLA: Record<string, string> = {
  "desplazamiento constante": "fraccion",
  "saltos alternados": "series-alternadas",
  "serie aditiva": "serie-aditiva",
  "progresión geométrica": "progresion-geometrica",
  "saltos crecientes": "saltos-crecientes",
  "bloque repetido": "bloque-repetido",
  "dos series intercaladas": "series-intercaladas",
  "encadenado": "encadenado-clasico",
  "lectura continua": "lectura-z",
  "operación entre fichas": "operacion-entre-fichas",
  "suma constante": "suma-por-linea",
  "fichas opuestas": "fichas-opuestas",
};
