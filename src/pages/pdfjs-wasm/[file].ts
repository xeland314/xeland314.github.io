import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { APIRoute } from "astro";

// Decodificadores que pdf.js pide por nombre (ver src/utils/pdfjsWasm.ts): salen del paquete
// instalado para que siempre sean de la misma versión.
const FILES = [
  "jbig2.wasm", "jbig2_nowasm_fallback.js",
  "openjpeg.wasm", "openjpeg_nowasm_fallback.js",
  "qcms_bg.wasm",
];

export const getStaticPaths = () => FILES.map((file) => ({ params: { file } }));

export const GET: APIRoute = async ({ params }) => {
  const body = await readFile(join(process.cwd(), "node_modules/pdfjs-dist/wasm", params.file!));
  const type = params.file!.endsWith(".wasm") ? "application/wasm" : "text/javascript";
  return new Response(new Uint8Array(body), { headers: { "Content-Type": type } });
};
