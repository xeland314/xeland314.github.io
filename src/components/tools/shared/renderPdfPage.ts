import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Dibuja una hoja en un lienzo nuevo, de `width` px de ancho. Cada llamada usa el suyo: pdf.js no
 * admite dos dibujos a la vez en el mismo lienzo, y quien llama decide si el resultado sigue vigente.
 */
export async function renderPdfPage(bytes: Uint8Array, pageIdx: number, width: number) {
  const doc = await pdfjsLib.getDocument({ data: bytes.slice(0), wasmUrl: PDFJS_WASM_URL }).promise;
  try {
    const page = await doc.getPage(pageIdx + 1);
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d", { alpha: false })!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    return { canvas, pageCount: doc.numPages };
  } finally {
    try { await doc.loadingTask.destroy(); } catch {}
  }
}

/** Copia `source` en el lienzo visible, ajustando su tamaño. */
export function showOnCanvas(target: HTMLCanvasElement, source: HTMLCanvasElement | HTMLImageElement) {
  target.width = source.width;
  target.height = source.height;
  target.getContext("2d")!.drawImage(source, 0, 0);
}
