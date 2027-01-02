// El «generador con lenguaje» de Pixel Desk: interpreta una descripción en
// español o inglés («un gato azul con rayas blancas y ojos verdes») y arma la
// paleta del gato. Todo local, sin llamadas externas: la magia está en el
// parser y en la paleta derivada con HSL, no en la nube.
import type { CatDesign } from "./design";
import { PRESETS, deriveChest, deriveEars, deriveNose, deriveStripes, hslToHex, newId } from "./design";

export interface ParsedCat {
  palette: string[]; // 6 roles resueltos
  solid: boolean;
  label: string; // «gato azul con manchas blancas»
  name: string; // sugerencia: «Michi Azul»
}

// ── Diccionarios de color (cuerpo) ──────────────────────────────────────────
const BODY_COLORS: Record<string, string> = {
  naranja: "#f1a449", orange: "#f1a449",
  gris: "#9aa0a8", gray: "#9aa0a8", grey: "#9aa0a8",
  blanco: "#f4f1ea", white: "#f4f1ea",
  negro: "#26282c", black: "#26282c",
  cafe: "#8a5a3b", chocolate: "#6f4630", marron: "#8a5a3b", brown: "#8a5a3b",
  crema: "#e3d3b3", cream: "#e3d3b3", beige: "#d9cbb0",
  dorado: "#d9a441", golden: "#d9a441", arena: "#d9bd8f", sand: "#d9bd8f",
  azul: "#4d7fd0", blue: "#4d7fd0",
  celeste: "#7db8e8", "light-blue": "#7db8e8", sky: "#7db8e8",
  turquesa: "#3aa6a0", teal: "#3aa6a0",
  verde: "#5da65a", green: "#5da65a",
  esmeralda: "#34a06a", emerald: "#34a06a",
  rojo: "#c94848", red: "#c94848",
  rosado: "#e88ab0", rosa: "#e88ab0", pink: "#e88ab0",
  fucsia: "#c956a6", magenta: "#c956a6",
  morado: "#9066c9", purple: "#9066c9",
  lila: "#a98ed4", lavanda: "#b9a8e0", lavender: "#b9a8e0",
  violeta: "#7d5bd6", violet: "#7d5bd6",
  amarillo: "#d9c33c", yellow: "#d9c33c",
  mostaza: "#c9a02e", mustard: "#c9a02e",
  plateado: "#b9bec7", silver: "#b9bec7",
};

const EYE_COLORS: Record<string, string> = {
  verdes: "#2f9e44", verde: "#2f9e44", green: "#2f9e44",
  azules: "#4dabf7", azul: "#4dabf7", blue: "#4dabf7",
  amarillos: "#f2c94c", amarillo: "#f2c94c", yellow: "#f2c94c", dorados: "#e8b84b",
  rojos: "#e03131", rojo: "#e03131", red: "#e03131",
  violetas: "#9775fa", violeta: "#9775fa", violet: "#9775fa",
  celestes: "#74c0fc", celeste: "#74c0fc",
  negros: "#26282c", negro: "#26282c", black: "#26282c",
  naranjas: "#f08c00", naranja: "#f08c00", orange: "#f08c00",
  ambar: "#e8b84b", amber: "#e8b84b",
};

const BREEDS: Record<string, { preset: typeof PRESETS[0]; label: string; name: string }> = {
  siames: { preset: PRESETS[3], label: "siamés", name: "Michi Siamés" },
  siamese: { preset: PRESETS[3], label: "siamés", name: "Michi Siamés" },
  esmoquin: { preset: PRESETS[2], label: "de esmoquín", name: "Michi Esmoquín" },
  tuxedo: { preset: PRESETS[2], label: "de esmoquín", name: "Michi Esmoquín" },
  smoking: { preset: PRESETS[2], label: "de esmoquín", name: "Michi Esmoquín" },
  calico: { preset: PRESETS[4], label: "tricolor", name: "Michi Tricolor" },
  tricolor: { preset: PRESETS[4], label: "tricolor", name: "Michi Tricolor" },
};

const COLOR_WORD = "[a-z\\-]+";

function stripDiacritics(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Busca un color con plurales y género: «blancas» → blanco, «rosadas» → rosado. */
function lookupColor(word: string, dict: Record<string, string>): string | null {
  if (dict[word]) return dict[word];
  const tries = [word];
  if (word.endsWith("es")) tries.push(word.slice(0, -2));
  if (word.endsWith("s")) tries.push(word.slice(0, -1));
  const stem = tries[tries.length - 1];
  if (/[oa]$/.test(stem)) tries.push(stem.slice(0, -1) + (stem.endsWith("a") ? "o" : "a"));
  for (const t of tries) if (dict[t]) return dict[t];
  return null;
}

interface ColorHit { word: string; hex: string; index: number }

/** Corre un patrón con el color como primer grupo; colorFirst indica si el
 *  color va delante (inglés) o detrás (español) de la parte del cuerpo. */
function scanColors(text: string, source: string, dict: Record<string, string>, colorFirst: boolean): ColorHit[] {
  const out: ColorHit[] = [];
  const re = new RegExp(source.replace("C", `(?:${COLOR_WORD})`), "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const word = m[1];
    const hex = lookupColor(word, dict);
    if (!hex) continue;
    const index = colorFirst
      ? m.index
      : m.index + m[0].length - word.length;
    out.push({ word, hex, index });
  }
  return out;
}

const RE_C = "[a-z\\-]+";

const PAT = {
  eyesEs: { src: String.raw`\bojos?\s+(?:de\s+)?(?:color\s+)?(C)`, first: false, dict: EYE_COLORS },
  eyesEn: { src: String.raw`\b(C)\s+eyes\b`, first: true, dict: EYE_COLORS },
  chestEs: { src: String.raw`\b(?:panza|pecho|barriga|vientre)\s+(?:de\s+)?(?:color\s+)?(C)`, first: false, dict: BODY_COLORS },
  chestEn: { src: String.raw`\b(C)\s+(?:belly|chest|tummy)\b`, first: true, dict: BODY_COLORS },
  earsEs: { src: String.raw`\borejas?\s+(?:de\s+)?(?:color\s+)?(C)`, first: false, dict: BODY_COLORS },
  earsEn: { src: String.raw`\b(C)\s+ears\b`, first: true, dict: BODY_COLORS },
  stripesEs: { src: String.raw`\b(?:rayas|manchas|lunares)\s+(?:de\s+)?(?:color\s+)?(C)`, first: false, dict: BODY_COLORS },
  stripesEn: { src: String.raw`\b(C)\s+(?:stripes|spots)\b`, first: true, dict: BODY_COLORS },
};

function scan(text: string, p: { src: string; first: boolean; dict: Record<string, string> }): ColorHit[] {
  return scanColors(text, p.src, p.dict, p.first);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Nombre en español de un color, tolerando plurales y género. */
function esName(word: string): string {
  if (ES_NAMES[word]) return ES_NAMES[word];
  const hex = lookupColor(word, BODY_COLORS);
  if (hex) {
    const key = Object.keys(BODY_COLORS).find((k) => BODY_COLORS[k] === hex && ES_NAMES[k]);
    if (key) return ES_NAMES[key];
  }
  return cap(word);
}
const ES_NAMES: Record<string, string> = {
  naranja: "Naranja", orange: "Naranja", gris: "Gris", gray: "Gris", grey: "Gris",
  blanco: "Blanco", white: "Blanco", negro: "Negro", black: "Negro",
  cafe: "Café", chocolate: "Chocolate", marron: "Marrón", brown: "Marrón",
  crema: "Crema", cream: "Crema", beige: "Beige", dorado: "Dorado", golden: "Dorado",
  arena: "Arena", sand: "Arena", azul: "Azul", blue: "Azul", celeste: "Celeste",
  sky: "Celeste", "light-blue": "Celeste", turquesa: "Turquesa", teal: "Turquesa",
  verde: "Verde", green: "Verde", esmeralda: "Esmeralda", emerald: "Esmeralda",
  rojo: "Rojo", red: "Rojo", rosado: "Rosado", rosa: "Rosa", pink: "Rosa",
  fucsia: "Fucsia", magenta: "Magenta", morado: "Morado", purple: "Morado",
  lila: "Lila", lavanda: "Lavanda", lavender: "Lavanda", violeta: "Violeta",
  violet: "Violeta", amarillo: "Amarillo", yellow: "Amarillo", mostaza: "Mostaza",
  mustard: "Mostaza", plateado: "Plateado", silver: "Plateado",
};

/**
 * Interpreta la descripción. Devuelve null si no encuentra nada útil
 * (la interfaz entonces sugiere ejemplos).
 */
export function parsePrompt(raw: string): ParsedCat | null {
  const text = stripDiacritics(raw.toLowerCase().trim());
  if (!text) return null;

  // raza, si la nombran
  let breed: (typeof BREEDS)[string] | null = null;
  for (const key of Object.keys(BREEDS)) {
    if (new RegExp(`\\b${key}\\b`).test(text)) { breed = BREEDS[key]; break; }
  }

  const eyes = scan(text, PAT.eyesEs)[0] || scan(text, PAT.eyesEn)[0] || null;
  const chestPart = scan(text, PAT.chestEs)[0] || scan(text, PAT.chestEn)[0] || null;
  const earPart = scan(text, PAT.earsEs)[0] || scan(text, PAT.earsEn)[0] || null;
  const stripePart = scan(text, PAT.stripesEs)[0] || scan(text, PAT.stripesEn)[0] || null;

  // colores atados a una parte: no cuentan para el cuerpo
  const used = [
    ...scan(text, PAT.eyesEs), ...scan(text, PAT.eyesEn),
    ...scan(text, PAT.chestEs), ...scan(text, PAT.chestEn),
    ...scan(text, PAT.earsEs), ...scan(text, PAT.earsEn),
    ...scan(text, PAT.stripesEs), ...scan(text, PAT.stripesEn),
  ].map((c) => c.index);

  // primer color libre del texto = cuerpo
  let body: ColorHit | null = null;
  {
    const re = new RegExp(`\\b(${COLOR_WORD})\\b`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (used.includes(m.index)) continue;
      const hex = lookupColor(m[1], BODY_COLORS);
      if (hex) { body = { word: m[1], hex, index: m.index }; break; }
    }
  }

  const wantsStripes =
    /\b(rayas|rayado|atigrado|manchado|manchas|lunares|tabby|stripes|striped|spots|spotted)\b/.test(text);
  const wantsSolid =
    /\b(sin rayas|liso|lisa|solido|solid|un color|plain)\b/.test(text);
  const spots =
    /\b(manchas|manchado|lunares|spots|spotted)\b/.test(text);

  if (!body && !breed && !stripePart && !chestPart && !earPart && !eyes && !wantsStripes && !wantsSolid) {
    return null;
  }

  // cuerpo: color dicho, o el de la raza
  const bodyHex = body ? body.hex : breed ? breed.preset.palette[0] : PRESETS[0].palette[0];
  const stripesHex = stripePart
    ? stripePart.hex
    : wantsSolid
      ? bodyHex
      : breed && !body
        ? breed.preset.palette[1]
        : deriveStripes(bodyHex);
  const chestHex = chestPart
    ? chestPart.hex
    : breed && !body
      ? breed.preset.palette[2]
      : deriveChest(bodyHex);
  const earsHex = earPart
    ? earPart.hex
    : breed && !body
      ? breed.preset.palette[3]
      : deriveEars(bodyHex);
  const eyesHex = eyes
    ? eyes.hex
    : breed && !body
      ? breed.preset.palette[4]
      : "#f2c94c";
  const noseHex = breed && !body ? breed.preset.palette[5] : deriveNose(bodyHex);

  const palette = [bodyHex, stripesHex, chestHex, earsHex, eyesHex, noseHex];
  const solid = wantsSolid && !stripePart;

  // etiqueta para enseñar qué entendió
  const bits: string[] = [];
  if (breed && !body) bits.push(breed.label);
  else if (body) bits.push(esName(body.word));
  if (spots && stripePart) bits.push("manchas " + esName(stripePart.word));
  else if (wantsStripes && stripePart) bits.push("rayas " + esName(stripePart.word));
  else if (wantsStripes && !wantsSolid) bits.push("rayas");
  if (wantsSolid) bits.push("liso");
  if (eyes) bits.push("ojos " + esName(eyes.word));
  const label = bits.length ? "gato " + bits.join(", ") : "gato";

  const name = breed && !body ? breed.name : "Michi " + (body ? esName(body.word) : "Pixel");

  return { palette, solid, label, name };
}

/** Paleta sorpresa, con semilla para poder repetir la misma. */
export function randomCat(seed?: number): ParsedCat {
  let t = (seed === undefined ? Date.now() : seed) >>> 0;
  const rng = () => {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const hue = Math.floor(rng() * 360);
  const sat = 0.35 + rng() * 0.4;
  const lig = 0.42 + rng() * 0.22;
  const body = hslToHex(hue, sat, lig);
  const eyeSet = ["#f2c94c", "#2f9e44", "#4dabf7", "#74c0fc", "#e8b84b", "#9775fa", "#e03131"];
  const palette = [
    body,
    rng() < 0.25 ? body : deriveStripes(body),
    deriveChest(body),
    deriveEars(body),
    eyeSet[Math.floor(rng() * eyeSet.length)],
    deriveNose(body),
  ];
  return {
    palette,
    solid: palette[1] === palette[0],
    label: "gato sorpresa",
    name: "Michi " + (ES_NAMES[Object.keys(ES_NAMES).find((k) => BODY_COLORS[k] === body) || ""] || "Random"),
  };
}

/** Convierte un parseo en diseño (aplicado a uno existente o nuevo). */
export function toDesign(parsed: ParsedCat, base?: CatDesign): CatDesign {
  const palette = parsed.palette.slice();
  if (parsed.solid) palette[1] = palette[0];
  return {
    id: base ? base.id : newId(),
    name: parsed.name,
    palette,
    extra: base ? base.extra : [],
    ov: base ? base.ov : {},
    skin: base?.skin,
  };
}
