import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
import { bestFaces, maskFromView, padFace, type Face, type Masks } from "./masks";
import type { PageRotation } from "./storage";
import modelUrl from "./yunet/face_detection_yunet_2023mar.onnx?url";
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1; // con más hilos haría falta aislar la página (COOP/COEP)

const INPUT = 640; // el modelo solo acepta 640×640
// medido con fotos de pantalla y cédulas: entera confunde más (manos, emojis) que por trozos
const MIN_SCORE_WHOLE = 0.5;
const MIN_SCORE_TILE = 0.35; // bajo a propósito: mejor un recuadro de más que una cara sin tapar

let session: Promise<ort.InferenceSession> | null = null;
function loadModel() {
  session ??= ort.InferenceSession.create(modelUrl);
  session.catch(() => { session = null; }); // sin red: que se pueda reintentar
  return session;
}

/** Busca caras en esas páginas, sin enviar nada fuera del navegador. */
export async function detectFaces(
  pdfBytes: Uint8Array,
  pages: number[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Masks> {
  const model = await loadModel();
  const doc = await pdfjsLib.getDocument({ data: pdfBytes.slice(0), wasmUrl: PDFJS_WASM_URL }).promise;
  const found: Masks = new Map();
  const canvas = document.createElement("canvas");
  try {
    for (const [k, i] of pages.entries()) {
      const page = await doc.getPage(i + 1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: (INPUT * 2) / Math.max(base.width, base.height) });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      page.cleanup();
      const faces: Face[] = [];
      // entera y en los cuatro giros (una cédula escaneada de lado), y por trozos para las pequeñas
      const whole = { x: 0, y: 0, w: canvas.width, h: canvas.height };
      for (const rot of [0, 90, 180, 270] as const) faces.push(...await look(model, canvas, whole, rot, MIN_SCORE_WHOLE));
      for (const tile of tiles(canvas.width, canvas.height)) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        faces.push(...await look(model, canvas, tile, 0, MIN_SCORE_TILE));
      }
      if (faces.length) found.set(i, bestFaces(faces).map(padFace));
      onProgress?.(k + 1, pages.length);
      await new Promise((r) => setTimeout(r, 0)); // deja respirar a la interfaz
    }
  } finally {
    await doc.loadingTask.destroy();
  }
  return found;
}

type Box = { x: number; y: number; w: number; h: number };

/** Trozos de media página, solapados para que ninguna cara quede partida entre dos. */
export function tiles(width: number, height: number): Box[] {
  const side = Math.min(width, height, Math.round(Math.max(width, height) / 2));
  const starts = (length: number) => {
    const n = length > side ? Math.ceil((length - side) / (side * 0.7)) + 1 : 1;
    return Array.from({ length: n }, (_, i) => (n > 1 ? Math.round(((length - side) * i) / (n - 1)) : 0));
  };
  return starts(width).flatMap((x) => starts(height).map((y) => ({ x, y, w: side, h: side })));
}

const square = typeof document === "undefined" ? null : document.createElement("canvas");

/** Pasa el modelo por una parte del lienzo, girada, y devuelve las caras en fracciones de la página. */
async function look(
  model: ort.InferenceSession, source: HTMLCanvasElement, part: Box, rot: PageRotation, minScore: number,
): Promise<Face[]> {
  const scale = INPUT / Math.max(part.w, part.h);
  const w = part.w * scale, h = part.h * scale;
  const [vw, vh] = rot % 180 ? [h, w] : [w, h]; // tamaño ya girado
  square!.width = square!.height = INPUT;
  const ctx = square!.getContext("2d", { willReadFrequently: true })!;
  ctx.fillRect(0, 0, INPUT, INPUT);
  ctx.imageSmoothingQuality = "high";
  ctx.translate(vw / 2, vh / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(source, part.x, part.y, part.w, part.h, -w / 2, -h / 2, w, h);
  const { data } = ctx.getImageData(0, 0, INPUT, INPUT);
  const plane = INPUT * INPUT;
  const input = new Float32Array(3 * plane); // BGR, de 0 a 255
  for (let p = 0; p < plane; p++) for (let c = 0; c < 3; c++) input[c * plane + p] = data[p * 4 + 2 - c];
  const out = await model.run({ input: new ort.Tensor("float32", input, [1, 3, INPUT, INPUT]) });

  const faces: Face[] = [];
  const unit = (v: number) => Math.min(1, Math.max(0, v));
  for (const stride of [8, 16, 32]) {
    const [cls, obj, box] = ["cls", "obj", "bbox"].map((n) => out[`${n}_${stride}`].data as Float32Array);
    const grid = INPUT / stride;
    for (let i = 0; i < cls.length; i++) {
      const score = Math.sqrt(unit(cls[i]) * unit(obj[i]));
      if (score < minScore) continue;
      const fw = Math.exp(box[i * 4 + 2]) * stride, fh = Math.exp(box[i * 4 + 3]) * stride;
      const x = ((i % grid) + box[i * 4]) * stride - fw / 2;
      const y = (Math.floor(i / grid) + box[i * 4 + 1]) * stride - fh / 2;
      const r = maskFromView({ x: x / vw, y: y / vh, w: fw / vw, h: fh / vh }, rot);
      faces.push({
        x: (part.x + r.x * part.w) / source.width,
        y: (part.y + r.y * part.h) / source.height,
        w: (r.w * part.w) / source.width,
        h: (r.h * part.h) / source.height,
        score,
      });
    }
  }
  return faces;
}
