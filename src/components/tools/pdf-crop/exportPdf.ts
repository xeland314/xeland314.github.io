import {
  PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFStream, decodePDFRawStream, degrees, type PDFPage,
} from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
import { maskToView, type Masks } from "./masks";
import { FULL_RECT, isFullRect, rectToCanvasRegion, totalRotation, type NormalizedRect } from "./pdfOperations";
import { rasterLongSide } from "./rasterSize";
import type { PageRotation, Quad } from "./storage";
import { warpImageData } from "./warp";
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface Edits {
  rects: Map<number, NormalizedRect>;
  quads: Map<number, Quad>;
  rotations: Map<number, PageRotation>;
  masks: Masks;
}

/**
 * Aplica giros, recortes y zonas tapadas. Las páginas recortadas o tapadas se guardan como imagen de
 * lo que se ve: un CropBox o un recuadro encima solo esconden el resto, y cualquiera podría
 * recuperarlo. Las demás se copian sin tocar.
 */
export async function exportPdf(
  bytes: Uint8Array,
  { rects, quads, rotations, masks }: Edits,
  onProgress?: (done: number, total: number) => void,
): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes);
  const pages = source.getPages();
  const rotate = (page: PDFPage, i: number) => {
    const extra = rotations.get(i);
    if (extra) page.setRotation(degrees(totalRotation(page.getRotation().angle, extra)));
  };
  const flattened = pages.map((_, i) => i).filter((i) => masks.get(i)?.length || quads.has(i) || !isFullRect(rects.get(i) ?? FULL_RECT));
  if (!flattened.length) {
    if (!rotations.size) return bytes;
    pages.forEach(rotate);
    return source.save();
  }

  const longSides = new Map(flattened.map((i) => {
    const { width, height } = pages[i].getCropBox();
    return [i, rasterLongSide(Math.max(width, height), largestImageSide(pages[i].node.Resources()))];
  }));
  // un enlace de otra página puede apuntar a una recortada y arrastrarla entera: se vacía antes
  for (const i of flattened) {
    const { node } = pages[i];
    for (const key of node.keys()) if (!["/Type", "/Parent"].includes(key.toString())) node.delete(key);
    node.set(PDFName.of("Resources"), source.context.obj({}));
  }

  // documento nuevo, para que los contenidos originales no queden sueltos dentro del archivo
  const out = await PDFDocument.create();
  const kept = pages.map((_, i) => i).filter((i) => !longSides.has(i));
  for (const i of kept) dropUnusedImages(pages[i]);
  const copies = new Map((await out.copyPages(source, kept)).map((page, k) => [kept[k], page]));
  const view = await pdfjsLib.getDocument({ data: bytes.slice(0), wasmUrl: PDFJS_WASM_URL }).promise;
  try {
    let done = 0;
    for (let i = 0; i < pages.length; i++) {
      const copy = copies.get(i);
      if (copy) {
        rotate(copy, i);
        out.addPage(copy);
        continue;
      }
      const page = await view.getPage(i + 1);
      const rotation = totalRotation(page.rotate, rotations.get(i) ?? 0);
      const base = page.getViewport({ scale: 1, rotation });
      const viewport = page.getViewport({ scale: longSides.get(i)! / Math.max(base.width, base.height), rotation });
      const full = newCanvas(Math.round(viewport.width), Math.round(viewport.height));
      await page.render({ canvasContext: full.ctx, viewport, canvas: full.canvas }).promise;
      page.cleanup();
      full.ctx.fillStyle = "#000000";
      for (const mask of masks.get(i) ?? []) {
        const { x, y, w, h } = maskToView(mask, rotations.get(i) ?? 0);
        full.ctx.fillRect(x * full.canvas.width, y * full.canvas.height, w * full.canvas.width, h * full.canvas.height);
      }
      const result = cropCanvas(full, rects.get(i) ?? FULL_RECT, quads.get(i));
      const jpg = await out.embedJpg(await toJpeg(result.canvas));
      const width = result.canvas.width / viewport.scale, height = result.canvas.height / viewport.scale;
      out.addPage([width, height]).drawImage(jpg, { x: 0, y: 0, width, height });
      await jpg.embed(); // escribe ya la imagen y libera su copia
      full.canvas.width = result.canvas.width = 0; // Safari tarda en soltar los lienzos
      onProgress?.(++done, flattened.length);
    }
  } finally {
    await view.loadingTask.destroy();
  }
  return out.save();
}

type Surface = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };

function newCanvas(width: number, height: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el lienzo");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

function cropCanvas({ canvas, ctx }: Surface, rect: NormalizedRect, quad?: Quad): Surface {
  const { width, height } = canvas;
  if (quad) {
    const corners = quad.map((p) => ({ x: p.x * width, y: p.y * height })) as Quad;
    const out = newCanvas(width, height);
    out.ctx.putImageData(warpImageData(ctx.getImageData(0, 0, width, height), corners, width, height), 0, 0);
    return out;
  }
  const { sx, sy, sw, sh } = rectToCanvasRegion(rect, width, height);
  const out = newCanvas(sw, sh);
  out.ctx.drawImage(canvas, -sx, -sy);
  return out;
}

async function toJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("No se pudo crear la imagen de la página");
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Muchos programas (jsPDF, FPDF…) dan a todas las páginas la misma lista de imágenes: sin esto, una
 * página sin recortar se llevaría consigo las de las recortadas.
 */
function dropUnusedImages({ node }: PDFPage) {
  const resources = node.Resources();
  const objects = resources?.lookup(PDFName.of("XObject"));
  if (!resources || !(objects instanceof PDFDict)) return;
  const contents = node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray().map((_, k) => contents.lookup(k)) : [contents];
  let code = "";
  try {
    for (const stream of streams) {
      if (stream instanceof PDFRawStream) code += new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()) + "\n";
    }
  } catch {
    return; // contenido ilegible: mejor no quitar nada que romper la página
  }
  const used = new Set(Array.from(code.matchAll(/\/([^\s/<>[\](){}%]+)\s+Do\b/g), ([, name]) => PDFName.of(name)));
  for (const name of used) {
    const object = objects.lookup(name);
    // un formulario sin recursos propios usa los de la página: no se sabe cuáles
    if (object instanceof PDFStream && object.dict.get(PDFName.of("Subtype")) === PDFName.of("Form")
      && !object.dict.has(PDFName.of("Resources"))) return;
  }
  const own = resources.clone(), ownObjects = objects.clone();
  for (const name of ownObjects.keys()) if (!used.has(name)) ownObjects.delete(name);
  own.set(PDFName.of("XObject"), ownObjects);
  node.set(PDFName.of("Resources"), own);
}

/** Lado mayor, en píxeles, de la imagen más grande de la página (0 si no tiene). */
function largestImageSide(resources: PDFDict | undefined, depth = 0): number {
  const objects = resources?.lookup(PDFName.of("XObject"));
  if (!(objects instanceof PDFDict) || depth > 3) return 0;
  let side = 0;
  for (const key of objects.keys()) {
    const object = objects.lookup(key);
    if (!(object instanceof PDFStream)) continue;
    for (const name of ["Width", "Height"]) {
      const value = object.dict.lookup(PDFName.of(name));
      if (value instanceof PDFNumber) side = Math.max(side, value.asNumber());
    }
    const inner = object.dict.lookup(PDFName.of("Resources"));
    if (inner instanceof PDFDict) side = Math.max(side, largestImageSide(inner, depth + 1));
  }
  return side;
}
