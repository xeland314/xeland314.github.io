/**
 * Carpeta con los decodificadores de pdf.js. Sin ella, las imágenes CCITT, JBIG2 y JPEG 2000
 * (típicas de escaneos) se dibujan en blanco, sin lanzar ningún error.
 */
export const PDFJS_WASM_URL =
  typeof location === "undefined" ? undefined : new URL("/pdfjs-wasm/", location.href).href;
