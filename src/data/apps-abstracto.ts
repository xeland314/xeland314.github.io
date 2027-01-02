// Apps de razonamiento abstracto: textos, ejercicio de muestra y descargas de sus páginas.

/** Los binarios van en un repositorio público aparte, sin código: los de las apps son privados. */
const DESCARGAS = "https://github.com/xeland314/apps-abstracto/releases/download";

export interface Descarga {
  sistema: "Android" | "Linux";
  detalle: string;
  archivo: string;
  url: string;
}

export interface AppAbstracto {
  slug: string;
  nombre: string;
  /** Color de la app sobre fondo claro y sobre fondo oscuro. */
  color: string;
  colorOscuro: string;
  icono: string;
  promesa: string;
  resumen: string;
  version: string;
  descargas: Descarga[];
  sumas: string;
  web?: { href: string; texto: string };
  prueba: { pregunta: string; dibujo?: string; opciones: { html: string; texto: string }[]; correcta: number; porque: string };
  capturas: { archivo: string; titulo: string; texto: string; alt: string }[];
  temas: { nombre: string; texto: string }[];
  sinRespuesta?: string;
}

const svg = (caja: string, clase: string, dentro: string) =>
  `<svg viewBox="${caja}" class="${clase}" aria-hidden="true">${dentro}</svg>`;

const PUNTOS: [number, number][][] = [
  [],
  [[20, 20]],
  [[11, 29], [29, 11]],
  [[11, 29], [20, 20], [29, 11]],
  [[11, 11], [29, 11], [11, 29], [29, 29]],
  [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]],
  [[11, 10], [29, 10], [11, 20], [29, 20], [11, 30], [29, 30]],
];
/** Ficha de dominó; sin valores, la que falta. */
const ficha = (arriba?: number, abajo?: number) => {
  const mitad = (v: number | undefined, y: number) =>
    v === undefined
      ? `<text x="20" y="${y + 29}" text-anchor="middle" font-size="26" font-weight="800" fill="#be123c">?</text>`
      : PUNTOS[v].map(([px, py]) => `<circle cx="${px}" cy="${py + y}" r="3.8" fill="#1c1917"/>`).join("");
  return svg("-2 -2 44 84", "h-24 w-auto", `<rect width="40" height="80" rx="7" fill="#fffdf5" stroke="${arriba === undefined ? "#be123c" : "#1c1917"}" stroke-width="2.5"/><path d="M6 40h28" stroke="#1c1917" stroke-width="1.5"/>${mitad(arriba, 0)}${mitad(abajo, 40)}`);
};

const recuadro = (dentro: string) =>
  svg("0 0 64 64", "h-16 w-16", `<rect x="1" y="1" width="62" height="62" rx="5" fill="#fff" stroke="#44403c" stroke-width="2"/>${dentro}`);
const flecha = (giro: number) =>
  recuadro(`<path transform="rotate(${giro} 32 32)" d="M32 9l15 19h-9v27H26V28h-9z" fill="#1c1917"/>`);
const letraF = (giro: number) => recuadro(`<path transform="rotate(${giro} 32 32)" d="M22 12h22v9H32v8h9v9h-9v14H22z" fill="#1c1917"/>`);
const falta = recuadro(`<text x="32" y="43" text-anchor="middle" font-size="32" font-weight="800" fill="#be123c">?</text>`);

const CARAS: Record<string, string> = {
  circulo: `<circle cx="20" cy="20" r="10" fill="none" stroke="#1c1917" stroke-width="3"/>`,
  punto: `<circle cx="20" cy="20" r="7" fill="#1c1917"/>`,
  lineas: `<path d="M9 12h22M9 20h22M9 28h22" stroke="#1c1917" stroke-width="3"/>`,
  flecha: `<path d="M20 7l9 11h-6v15h-6V18h-6z" fill="#1c1917"/>`,
  triangulo: `<path d="M20 9l12 21H8z" fill="none" stroke="#1c1917" stroke-width="3"/>`,
  estrella: `<path d="M20 7l4 9 10 1-7.500 6.500 2.200 9.800L20 28l-8.700 5.300 2.200-9.800L6 17l10-1z" fill="#1c1917"/>`,
};
const cara = (c: string, x = 0, y = 0) =>
  `<g transform="translate(${x} ${y})"><rect width="40" height="40" fill="#fff" stroke="#44403c" stroke-width="2"/>${CARAS[c]}</g>`;
const plantilla = svg("-2 -2 164 124", "h-44 w-auto",
  cara("triangulo", 40, 0) + cara("circulo", 0, 40) + cara("flecha", 40, 40) + cara("lineas", 80, 40) + cara("punto", 120, 40) + cara("estrella", 40, 80));
const unaCara = (c: string) => svg("-2 -2 44 44", "h-12 w-12", cara(c));

const texto = (t: string) => ({ html: t, texto: t });

/** Datos comunes de las cinco apps que comparten repositorio de descargas. */
const publicada = (slug: string, archivo: string, version = "1.1.0") => ({
  slug,
  version,
  icono: `/images/apps/${slug}/icono.svg`,
  sumas: `${DESCARGAS}/${slug}-v${version}/SHA256SUMS.txt`,
  descargas: [
    { sistema: "Android", detalle: "Android 7.0 o posterior", archivo: `${archivo}-${version}.apk`, url: `${DESCARGAS}/${slug}-v${version}/${archivo}-${version}.apk` },
    { sistema: "Linux", detalle: "64 bits; Ubuntu 22.04, Debian 12 o posterior", archivo: `${archivo}-${version}-linux-x64.tar.gz`, url: `${DESCARGAS}/${slug}-v${version}/${archivo}-${version}-linux-x64.tar.gz` },
  ] satisfies Descarga[],
});

const ROTADOR = "https://github.com/xeland314/image_rotator/releases/download/v1.3.0";

export const APPS_ABSTRACTO: AppAbstracto[] = [
  {
    ...publicada("dominos", "Dominos"),
    nombre: "Dominós",
    color: "#15803d",
    colorOscuro: "#4ade80",
    promesa: "Escribe las fichas y mira qué regla siguen",
    resumen: "Copia el tablero del examen con un teclado hecho para fichas. La app encuentra la que falta y enseña la cuenta, mitad por mitad.",
    web: { href: "/dominos/practica/", texto: "Practicar en la web" },
    prueba: {
      pregunta: "¿Qué ficha continúa la fila?",
      dibujo: [ficha(1, 2), ficha(3, 5), ficha(5, 1), ficha(0, 4), ficha()].join(""),
      opciones: [
        { html: ficha(2, 1), texto: "2 arriba, 1 abajo" },
        { html: ficha(0, 2), texto: "blanco arriba, 2 abajo" },
        { html: ficha(2, 0), texto: "2 arriba, blanco abajo" },
        { html: ficha(3, 0), texto: "3 arriba, blanco abajo" },
      ],
      correcta: 2,
      porque: "Arriba suma 2 y abajo suma 3. Después del 6 sigue el blanco, como en un reloj de siete horas: 0 + 2 = 2 y 4 + 3 = 7, que vuelve a 0.",
    },
    capturas: [
      { archivo: "escribir", titulo: "Escribe", texto: "Solo pulsas los números: la notación d12 d35 se completa sola.", alt: "Teclado de Dominós con la notación d12 d35 d51 d04 dxx escrita y las fichas dibujadas encima" },
      { archivo: "resuelto", titulo: "Entiende", texto: "Las dos series por separado y la vuelta del 6 al blanco.", alt: "Dominós explica que la mitad superior cambia +2 y la inferior +3" },
      { archivo: "practicar", titulo: "Practica", texto: "Ejercicios nuevos en tres niveles, con pistas.", alt: "Ejercicio de práctica de Dominós con cuatro opciones" },
    ],
    temas: [
      { nombre: "Cinco tableros", texto: "Fila, matriz, círculo, cascada y cruz." },
      { nombre: "Opciones A–E", texto: "Si las agregas, señala cuál es la correcta." },
      { nombre: "Guía", texto: "Una ficha por regla, con su ejemplo resuelto." },
      { nombre: "Exportar", texto: "Uno o varios ejercicios, con su explicación, en PNG, PDF o ZIP." },
    ],
    sinRespuesta: "Si varias fichas cumplen una regla igual de simple, lo dice en lugar de elegir una.",
  },
  {
    ...publicada("series", "Series"),
    nombre: "Series",
    color: "#4338ca",
    colorOscuro: "#a5b4fc",
    promesa: "Encuentra el número o la letra que falta",
    resumen: "Escribe la serie tal como está en el examen, con números, letras o las dos cosas. La app separa cada parte y explica sus saltos.",
    prueba: {
      pregunta: "¿Qué número sigue?  3, 12, 48, 192, …",
      opciones: [texto("384"), texto("576"), texto("768"), texto("240")],
      correcta: 2,
      porque: "Cada término es el anterior por 4: 192 × 4 = 768. Con 384 se multiplica por 2; con 576, por 3; y con 240 se suma 48.",
    },
    capturas: [
      { archivo: "escribir", titulo: "Escribe", texto: "El hueco puede estar en cualquier lugar de la serie.", alt: "Series con A5, D10, F12, un hueco, K26 y N52, y las opciones del examen" },
      { archivo: "resuelto", titulo: "Entiende", texto: "Letras y números por separado, con los saltos de cada uno.", alt: "Series explica que la respuesta es I24 y muestra los saltos de la letra y del número" },
      { archivo: "practicar", titulo: "Practica", texto: "Cada opción falsa dice qué error lleva a ella.", alt: "Ejercicio de práctica de Series con cuatro opciones" },
    ],
    temas: [
      { nombre: "Números y letras", texto: "Sumas, productos, saltos que crecen, cuadrados, series intercaladas y más." },
      { nombre: "Con Ñ o sin Ñ", texto: "Avisa cuando la respuesta depende del abecedario que use tu examen." },
      { nombre: "Guía", texto: "Una ficha por regla y el orden en que conviene probarlas." },
      { nombre: "Exportar", texto: "Uno o varios ejercicios, con su explicación, en PNG, PDF o ZIP." },
    ],
    sinRespuesta: "Si dos reglas igual de simples dan respuestas distintas, lo dice en lugar de elegir una.",
  },
  {
    ...publicada("certezas", "Certezas"),
    nombre: "Certezas",
    color: "#c2410c",
    colorOscuro: "#fdba74",
    promesa: "Certezas, días, parentesco y orden, paso a paso",
    resumen: "Arma el enunciado tocando palabras. La app lo recorre igual que lo harías en papel y te enseña por dónde empezar.",
    prueba: {
      pregunta: "Si pasado mañana es lunes, ¿qué día fue anteayer?",
      opciones: [texto("Miércoles"), texto("Jueves"), texto("Viernes"), texto("Sábado")],
      correcta: 1,
      porque: "Primero averigua qué día es hoy: dos días antes del lunes, sábado. Anteayer es dos días antes del sábado: jueves.",
    },
    capturas: [
      { archivo: "escribir", titulo: "Arma la frase", texto: "Las palabras del enunciado ya son teclas.", alt: "Certezas con la frase «La hija de la esposa del único hijo de mi madre» y teclas de parentesco" },
      { archivo: "resuelto", titulo: "Entiende", texto: "Lee la frase de derecha a izquierda, persona por persona.", alt: "Certezas resuelve el parentesco paso a paso: mi madre, yo, mi esposa, mi hija" },
      { archivo: "practicar", titulo: "Practica", texto: "16 tipos de ejercicio en tres niveles.", alt: "Ejercicio de práctica de Certezas sobre los días de la semana, con cuatro opciones" },
    ],
    temas: [
      { nombre: "Certezas", texto: "Cuántas extracciones aseguran lo que se pide, en el peor caso." },
      { nombre: "Días", texto: "El ayer del anteayer del mañana, sin perderse." },
      { nombre: "Parentesco", texto: "Qué es de mí la hija de la esposa de…" },
      { nombre: "Orden", texto: "Pisos, filas y llegadas a partir de pistas." },
      { nombre: "Exportar", texto: "Uno o varios ejercicios, con su explicación, en PNG, PDF o ZIP." },
    ],
    sinRespuesta: "Si faltan datos, muestra todas las respuestas posibles y qué falta saber. Si se contradicen, también lo dice.",
  },
  {
    ...publicada("cubos", "Cubos"),
    nombre: "Cubos y vistas",
    color: "#0f766e",
    colorOscuro: "#5eead4",
    promesa: "Pliega la plantilla y gira el cubo con el dedo",
    resumen: "Dibuja la plantilla del examen y ciérrala poco a poco en 3D para comprobar qué caras quedan juntas y cuáles opuestas.",
    prueba: {
      pregunta: "Al armar el cubo, ¿qué cara queda opuesta a la flecha?",
      dibujo: plantilla,
      opciones: [
        { html: unaCara("circulo"), texto: "Círculo" },
        { html: unaCara("estrella"), texto: "Estrella" },
        { html: unaCara("lineas"), texto: "Líneas" },
        { html: unaCara("punto"), texto: "Punto" },
      ],
      correcta: 3,
      porque: "En una tira recta, salta una casilla: la siguiente es la opuesta. Desde la flecha saltas las líneas y llegas al punto.",
    },
    capturas: [
      { archivo: "escribir", titulo: "Dibuja", texto: "Toca las casillas y pon el dibujo de cada cara.", alt: "Cubos con una plantilla en cruz de seis caras dibujadas" },
      { archivo: "resuelto", titulo: "Pliega", texto: "Una barra cierra la plantilla y el cubo se gira.", alt: "Cubos muestra los tres pares de caras opuestas y la plantilla en 3D a medio plegar" },
      { archivo: "practicar", titulo: "Practica", texto: "12 tipos de ejercicio, del más simple al más difícil.", alt: "Ejercicio de práctica de Cubos: el mismo cubo en dos posiciones y qué cara queda opuesta" },
    ],
    temas: [
      { nombre: "Plantillas", texto: "Qué cubo se forma y qué cara queda enfrente." },
      { nombre: "Posiciones", texto: "El mismo cubo visto varias veces: qué hay detrás." },
      { nombre: "Vistas", texto: "Superior, frontal y laterales, y cuántos cubos hay." },
      { nombre: "Exportar", texto: "Uno o varios ejercicios, con su explicación, en PNG, PDF o ZIP." },
    ],
    sinRespuesta: "Si las posiciones admiten varios cubos, muestra solo lo que es seguro en todos.",
  },
  {
    ...publicada("figuras", "Figuras"),
    nombre: "Figuras",
    color: "#a21caf",
    colorOscuro: "#f0abfc",
    promesa: "Descubre qué cambia de un recuadro al siguiente",
    resumen: "Recrea los recuadros del examen con formas, rellenos y giros. La app sigue cada detalle por separado y dibuja el que falta.",
    prueba: {
      pregunta: "¿Qué figura continúa la serie?",
      dibujo: [flecha(0), flecha(135), flecha(270), falta].join(""),
      opciones: [
        { html: flecha(0), texto: "Flecha hacia arriba" },
        { html: flecha(315), texto: "Flecha hacia arriba a la izquierda" },
        { html: flecha(90), texto: "Flecha hacia la derecha" },
        { html: flecha(45), texto: "Flecha hacia arriba a la derecha" },
      ],
      correcta: 3,
      porque: "La flecha gira 135° a la derecha en cada paso. Desde la izquierda (270°) llega a 405°, que es una vuelta completa más 45°.",
    },
    capturas: [
      { archivo: "escribir", titulo: "Recrea", texto: "16 formas con relleno, tamaño, giro, lugar y cantidad.", alt: "Figuras con una matriz de tres por tres y su teclado de formas" },
      { archivo: "resuelto", titulo: "Entiende", texto: "Dibuja el recuadro que falta y dice la regla de cada detalle.", alt: "Figuras dibuja un círculo blanco y explica la regla de forma y de relleno" },
      { archivo: "practicar", titulo: "Practica", texto: "17 tipos de ejercicio en tres niveles.", alt: "Ejercicio de práctica de Figuras: qué figura no pertenece al grupo" },
    ],
    temas: [
      { nombre: "Series", texto: "De 4 a 8 recuadros, falte el que falte." },
      { nombre: "Analogías", texto: "A es a B como C es a…" },
      { nombre: "Matrices", texto: "De 3 × 3, 2 × 3 y 2 × 4." },
      { nombre: "Figura excluida", texto: "Cuál no pertenece al grupo." },
      { nombre: "Exportar", texto: "Uno o varios ejercicios, con su explicación, en PNG, PDF o ZIP." },
    ],
    sinRespuesta: "Si más de una figura puede completar el ejercicio, lo dice en lugar de elegir una.",
  },
  {
    slug: "image-rotator",
    nombre: "Rotador de imágenes",
    color: "#2563eb",
    colorOscuro: "#93c5fd",
    icono: "/images/apps/image-rotator/icono.webp",
    version: "1.3.0",
    promesa: "Gira la figura del examen y comprueba cómo queda",
    resumen: "Toma una foto del ejercicio, encadena los giros que pide y mira el resultado con el arco recorrido y la cuenta de los grados.",
    web: { href: "/rotador-imagenes/", texto: "Usar en la web" },
    sumas: `${ROTADOR}/SHA256SUMS.txt`,
    descargas: [
      { sistema: "Android", detalle: "Android 7.0 o posterior", archivo: "RotadorImagenes-1.3.0.apk", url: `${ROTADOR}/RotadorImagenes-1.3.0.apk` },
      { sistema: "Linux", detalle: "64 bits; Ubuntu 22.04, Debian 12 o posterior", archivo: "RotadorImagenes-1.3.0-x86_64.AppImage", url: `${ROTADOR}/RotadorImagenes-1.3.0-x86_64.AppImage` },
    ],
    prueba: {
      pregunta: "Gira la F 270° antihorario y luego 90° horario. ¿Cómo queda?",
      dibujo: letraF(0),
      opciones: [
        { html: letraF(90), texto: "Girada 90° a la derecha" },
        { html: letraF(180), texto: "Girada media vuelta" },
        { html: letraF(0), texto: "Como al principio" },
        { html: letraF(270), texto: "Girada 90° a la izquierda" },
      ],
      correcta: 1,
      porque: "Resta los giros contrarios: −270° + 90° = −180°. Media vuelta queda igual hacia un lado que hacia el otro.",
    },
    capturas: [
      { archivo: "resuelto", titulo: "Gira", texto: "El arco enseña el recorrido y las vueltas completas.", alt: "Rotador de imágenes con una flecha girada 225 grados y el arco recorrido" },
      { archivo: "escribir", titulo: "Encadena", texto: "Agrega, corrige y reordena los giros.", alt: "Lista de operaciones de 90, 45 y 90 grados en sentido horario" },
      { archivo: "practicar", titulo: "Practica", texto: "Tres niveles, sin necesidad de foto.", alt: "Modo práctica: cómo queda la letra F después de dos giros" },
    ],
    temas: [
      { nombre: "Giros encadenados", texto: "Horarios y antihorarios, de más de una vuelta si hace falta." },
      { nombre: "Recorte", texto: "Quédate solo con la figura que quieres girar." },
      { nombre: "Exportación", texto: "El resultado como imagen o todos los pasos en un ZIP." },
    ],
  },
];

export const appAbstracto = (slug: string) => APPS_ABSTRACTO.find((a) => a.slug === slug)!;
