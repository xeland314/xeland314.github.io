import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium, type Page } from "playwright-core";
import { inject } from "vitest";

export const ESCANEO = join(import.meta.dirname, "escaneo-girado.pdf");

/** Abre la herramienta en el Chrome instalado. `errores` junta los fallos de la página. */
export async function abrir(ruta: string) {
  const navegador = await chromium.launch({ channel: "chrome" });
  const contexto = await navegador.newContext({ viewport: { width: 1400, height: 1100 } });
  const pagina = await contexto.newPage();
  const errores: string[] = [];
  pagina.on("pageerror", (e) => errores.push(e.message));
  pagina.on("dialog", (d) => { errores.push(d.message()); void d.accept(); });
  await pagina.goto(inject("url") + ruta);
  await pagina.locator('input[type="file"]').first().waitFor({ state: "attached" });
  return { navegador, pagina, errores };
}

/** Pulsa el botón y devuelve el archivo descargado. */
export async function descargar(pagina: Page, boton: RegExp): Promise<Uint8Array> {
  const [descarga] = await Promise.all([
    pagina.waitForEvent("download"),
    pagina.getByRole("button", { name: boton }).click(),
  ]);
  const destino = join(await mkdtemp(join(tmpdir(), "e2e-")), "salida");
  await descarga.saveAs(destino);
  return new Uint8Array(await readFile(destino));
}

export type Imagen = { ancho: number; alto: number; rgba: Uint8ClampedArray };
export type Region = { x: number; y: number; w: number; h: number };
export const TODO: Region = { x: 0, y: 0, w: 1, h: 1 };

/** Dibuja las hojas de un PDF en Node, sin pasar por el código de la web. */
export async function dibujar(bytes: Uint8Array, girar: Record<number, number> = {}): Promise<Imagen[]> {
  const doc = await pdfjs.getDocument({
    data: bytes.slice(),
    wasmUrl: join(process.cwd(), "node_modules/pdfjs-dist/wasm/"),
    verbosity: 0,
  }).promise;
  const fabrica = doc.canvasFactory as { create(w: number, h: number): { canvas: any; context: any } };
  const hojas: Imagen[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const hoja = await doc.getPage(n);
    const rotation = (hoja.rotate + (girar[n] ?? 0) + 360) % 360;
    const base = hoja.getViewport({ scale: 1, rotation });
    const viewport = hoja.getViewport({ scale: 600 / base.width, rotation });
    const ancho = Math.round(viewport.width);
    const alto = Math.round(viewport.height);
    const { canvas, context } = fabrica.create(ancho, alto);
    await hoja.render({ canvas, canvasContext: context, viewport }).promise;
    hojas.push({ ancho, alto, rgba: context.getImageData(0, 0, ancho, alto).data });
  }
  await doc.loadingTask.destroy();
  return hojas;
}

/** Gris medio (0-255) de una región en una cuadrícula de 40×40. */
function cuadricula({ ancho, alto, rgba }: Imagen, r: Region): number[] {
  const N = 40;
  const suma = new Array<number>(N * N).fill(0);
  const cuenta = new Array<number>(N * N).fill(0);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const i = Math.floor((((x + 0.5) / ancho - r.x) / r.w) * N);
    const j = Math.floor((((y + 0.5) / alto - r.y) / r.h) * N);
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    const p = (y * ancho + x) * 4;
    suma[j * N + i] += (rgba[p] + rgba[p + 1] + rgba[p + 2]) / 3;
    cuenta[j * N + i]++;
  }
  return suma.map((s, k) => s / Math.max(1, cuenta[k]));
}

/** Diferencia media de gris (0-255) entre `salida` entera y la región esperada del original. */
export function diferencia(salida: Imagen, original: Imagen, region: Region = TODO): number {
  const a = cuadricula(salida, TODO);
  const b = cuadricula(original, region);
  return a.reduce((s, v, k) => s + Math.abs(v - b[k]), 0) / a.length;
}

/** Centro de lo rojo y parte de la hoja que ocupa, de 0 a 1, o null si no hay. */
export function centroRojo({ ancho, alto, rgba }: Imagen): { x: number; y: number; area: number } | null {
  let sx = 0, sy = 0, n = 0;
  for (let p = 0; p < rgba.length; p += 4) {
    if (rgba[p] - rgba[p + 1] < 25) continue;
    sx += (p / 4) % ancho;
    sy += Math.floor(p / 4 / ancho);
    n++;
  }
  return n ? { x: sx / n / ancho, y: sy / n / alto, area: n / ancho / alto } : null;
}

/** Un ZIP con el escaneo dos veces, una en una carpeta, y un archivo que no es PDF. */
export async function zipDeEscaneos() {
  const zip = new JSZip();
  const pdf = await readFile(ESCANEO);
  zip.file("uno.pdf", pdf).file("carpeta/dos.pdf", pdf).file("notas.txt", "no es un PDF");
  return { name: "escaneos.zip", mimeType: "application/zip", buffer: await zip.generateAsync({ type: "nodebuffer" }) };
}

/** Nombre y contenido de cada archivo de un ZIP, en orden alfabético. */
export async function abrirZip(bytes: Uint8Array): Promise<[string, Uint8Array][]> {
  const archivos = Object.values((await JSZip.loadAsync(bytes)).files).filter((f) => !f.dir);
  archivos.sort((a, b) => a.name.localeCompare(b.name));
  return Promise.all(archivos.map(async (f) => [f.name, await f.async("uint8array")] as [string, Uint8Array]));
}

/** Contenido del lienzo de la vista previa. */
export async function vista(pagina: Page): Promise<Imagen> {
  const { ancho, alto, datos } = await pagina.locator("canvas").first().evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
    let s = "";
    for (let i = 0; i < data.length; i += 8192) s += String.fromCharCode(...data.subarray(i, i + 8192));
    return { ancho: c.width, alto: c.height, datos: btoa(s) };
  });
  return { ancho, alto, rgba: new Uint8ClampedArray(Buffer.from(datos, "base64")) };
}

/** Máxima diferencia admitida al comparar hojas; un giro o un reflejo pasan de 40. */
export const TOLERANCIA = 8;
