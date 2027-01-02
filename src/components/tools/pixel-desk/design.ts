// Modelo de gato + paletas de serie + utilidades de color.
//
// Un gato = paleta de 6 zonas (las de cat.png) + colores extra pintados a mano
// + retoques por píxel. El orden de la paleta es el de zonas:
//   [ cuerpo, rayas/manchas, pecho y patas, orejas, ojos, nariz ]
// Es el formato que leen pixel-desk, su versión mínima y la app de Android.
import presets from "./presets.json";

export interface CatDesign {
  id: string;
  name: string;
  palette: string[]; // 6 hex #rrggbb
  extra: string[]; // colores adicionales pintados a mano (índices 6+)
  /** frame → lista de píxeles [x, y, valor]; valor 0 = borrar, 1-6 zonas, 7+ extra */
  ov: Record<number, Px[]>;
  /** Lo pintado en el modelo 3D (ver skin.ts): celda → valor, como en ov. */
  skin?: Record<number, number>;
}

/** x, y, valor y, si viene de la piel, un 1: lleva la sombra de su sitio. */
export type Px = [number, number, number, 1?];

let uid = 0;
export function newId(): string {
  uid += 1;
  return "g" + Date.now().toString(36) + "-" + uid;
}

// ── Color ───────────────────────────────────────────────────────────────────
export function normalizeHex(h: string): string {
  let s = (h || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(s)) return "#000000";
  return "#" + s.toLowerCase();
}

export function hexToRgb(hex: string): [number, number, number] {
  const s = normalizeHex(hex).slice(1);
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}

export function hexToHsl(hex: string): [number, number, number] {
  const [r0, g0, b0] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r0, g0, b0);
  const min = Math.min(r0, g0, b0);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r0) h = ((g0 - b0) / d + (g0 < b0 ? 6 : 0)) / 6;
    else if (max === g0) h = ((b0 - r0) / d + 2) / 6;
    else h = ((r0 - g0) / d + 4) / 6;
  }
  return [h * 360, s, l];
}

export function hslToHex(h: number, s: number, l: number): string {
  const h1 = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return rgbToHex(v, v, v);
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return rgbToHex(f(h1 + 1 / 3) * 255, f(h1) * 255, f(h1 - 1 / 3) * 255);
}

/** Rayas por defecto: mismo tono, más oscuro y algo más saturado. */
export function deriveStripes(body: string): string {
  const [h, s, l] = hexToHsl(body);
  return hslToHex(h, Math.min(1, s * 1.15 + 0.08), Math.max(0.12, l - 0.17));
}

/** Pecho: más claro y cremoso. */
export function deriveChest(body: string): string {
  const [h, s, l] = hexToHsl(body);
  return hslToHex(h + 8, Math.max(0, s - 0.14), Math.min(0.94, l + 0.24));
}

export function deriveEars(body: string): string {
  const [h, s, l] = hexToHsl(body);
  return hslToHex(h + 4, Math.max(0, s - 0.06), Math.min(0.92, l + 0.12));
}

/** Nariz: rosada, más apagada en los gatos oscuros. */
export function deriveNose(body: string): string {
  const l = hexToHsl(body)[2];
  return hslToHex(352, 0.48, l > 0.45 ? 0.68 : 0.5);
}

// ── Gatos de serie ──────────────────────────────────────────────────────────
export interface Preset {
  id: string;
  name: string;
  palette: string[];
}

/** Los mismos que trae pixel-desk (scripts/pixel-desk-cat.py). */
export const PRESETS: Preset[] = presets;

/** Gato nuevo a partir de un preset (o del original si no se dice nada). */
export function designFrom(preset: Preset, name?: string): CatDesign {
  return {
    id: newId(),
    name: name || preset.name,
    palette: preset.palette.slice(),
    extra: [],
    ov: {},
  };
}

export function cloneDesign(d: CatDesign, name?: string): CatDesign {
  const ov: CatDesign["ov"] = {};
  for (const k of Object.keys(d.ov)) ov[+k] = d.ov[+k].map((p) => p.slice() as Px);
  return { id: newId(), name: name || d.name, palette: d.palette.slice(), extra: d.extra.slice(), ov, skin: d.skin };
}

/** Versión del formato. En la 1, el sexto color era una sombra y no la nariz. */
const FORMAT = 2;
const MAX_EXTRA = 16;
const isHex = (h: unknown): h is string => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);

/** El gato tal como se guarda en un archivo. */
export function packDesign(d: CatDesign) {
  return { v: FORMAT, id: d.id, name: d.name, palette: d.palette.slice(), extra: d.extra.slice(), ov: d.ov, skin: d.skin };
}

/** Celdas pintadas de un archivo, sin lo que no tenga sentido. */
function readSkin(raw: unknown, colors: number): Record<number, number> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const ok = Object.entries(raw).filter(([k, v]) => /^\d{1,5}$/.test(k) && Number.isInteger(v) && v >= 1 && v <= colors);
  return ok.length ? Object.fromEntries(ok) : undefined;
}

/** Lee un gato guardado; null si no lo es. */
export function readDesign(raw: unknown): CatDesign | null {
  const d = raw as Partial<CatDesign> & { v?: number };
  if (!d || typeof d !== "object" || !Array.isArray(d.palette) || d.palette.length !== 6 || !d.palette.every(isHex)) return null;
  const extra = d.extra ?? [];
  if (!Array.isArray(extra) || extra.length > MAX_EXTRA || !extra.every(isHex)) return null;
  const palette = d.palette.map(normalizeHex);
  if (!(Number(d.v) >= 2)) palette[5] = palette[1];
  const skin = readSkin(d.skin, 6 + extra.length);
  const ov: CatDesign["ov"] = {};
  for (const [k, list] of Object.entries(d.ov ?? {})) {
    if (!/^\d+$/.test(k) || !Array.isArray(list)) continue;
    const px = list.filter((p) => Array.isArray(p) && p.length >= 3 && p.slice(0, 3).every(Number.isInteger) && p[2] >= 0 && p[2] <= 6 + extra.length
      // Estos salen de la piel: se vuelven a calcular.
      && !(skin && p[3] === 1));
    if (px.length) ov[+k] = px.map((p) => [p[0], p[1], p[2]]);
  }
  return { id: String(d.id || newId()), name: String(d.name || "Michi").slice(0, 40), palette, extra: extra.map(normalizeHex), ov, skin };
}

/** Los gatos de un .json (uno o varios) o de un .html hecho aquí. */
export function parseDesigns(text: string): CatDesign[] {
  const web = /window\.PixelDeskDesigns = (\[.*\]);/.exec(text);
  try {
    const data: unknown = JSON.parse(web ? web[1] : text);
    return (Array.isArray(data) ? data : [data]).map(readDesign).filter((d) => d !== null).map((d) => ({ ...d, id: newId() }));
  } catch {
    return [];
  }
}

/** Guarda/carga en localStorage (la sesión de edición del usuario). */
const LS_KEY = "pixel-desk-designs-v1";

export function loadDesigns(): CatDesign[] | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list) || list.length === 0) return null;
    const ok = list.map(readDesign).filter((d) => d !== null);
    return ok.length ? ok : null;
  } catch {
    return null;
  }
}

export function saveDesigns(list: CatDesign[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list.map(packDesign)));
  } catch {
    /* modo privado: se ignora */
  }
}
