import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { createFaceDetector, padFace } from "page-detectors/faces";
import modelUrl from "page-detectors/yunet.onnx?url";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
import type { Masks } from "./masks";
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1; // con más hilos haría falta aislar la página (COOP/COEP)

const LONG_SIDE = 1280;

let detector: ReturnType<typeof createFaceDetector> | null = null;
function loadDetector() {
  detector ??= createFaceDetector(ort, modelUrl);
  detector.catch(() => { detector = null; }); // sin red: que se pueda reintentar
  return detector;
}

/** Busca caras en esas páginas, sin enviar nada fuera del navegador. */
export async function detectFaces(
  pdfBytes: Uint8Array,
  pages: number[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Masks> {
  const { find } = await loadDetector();
  const doc = await pdfjsLib.getDocument({ data: pdfBytes.slice(0), wasmUrl: PDFJS_WASM_URL }).promise;
  const found: Masks = new Map();
  const canvas = document.createElement("canvas");
  try {
    for (const [k, i] of pages.entries()) {
      const page = await doc.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(base.width, base.height) });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      page.cleanup();
      const faces = await find(ctx.getImageData(0, 0, canvas.width, canvas.height), { signal });
      if (faces.length) found.set(i, faces.map(padFace));
      onProgress?.(k + 1, pages.length);
      await new Promise((r) => setTimeout(r, 0)); // deja respirar a la interfaz
    }
  } finally {
    await doc.loadingTask.destroy();
  }
  return found;
}
