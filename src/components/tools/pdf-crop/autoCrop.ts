import { findSidebar } from "page-detectors";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const ANALYSIS_WIDTH = 800;

/**
 * Recorte inteligente: por cada página con barra lateral, qué fracción del ancho conservar.
 * Las páginas sin barra no aparecen en el resultado y quedan enteras: cada una se decide sola,
 * porque copiar el corte de las vecinas mordía preguntas.
 */
export async function detectSidebarCuts(
  pdfBytes: Uint8Array,
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Map<number, number>> {
  const doc = await pdfjsLib.getDocument({ data: pdfBytes.slice(0), wasmUrl: PDFJS_WASM_URL }).promise;
  const cuts = new Map<number, number>();
  const canvas = document.createElement("canvas");
  try {
    for (let i = 0; i < doc.numPages; i++) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const page = await doc.getPage(i + 1);
      const viewport = page.getViewport({ scale: ANALYSIS_WIDTH / page.getViewport({ scale: 1 }).width });
      canvas.width = ANALYSIS_WIDTH;
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      page.cleanup();
      const sidebar = findSidebar(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (sidebar) cuts.set(i, sidebar.cut);
      onProgress?.(i + 1, doc.numPages);
      await new Promise((r) => setTimeout(r, 0)); // deja respirar a la interfaz
    }
  } finally {
    await doc.loadingTask.destroy();
  }
  return cuts;
}
