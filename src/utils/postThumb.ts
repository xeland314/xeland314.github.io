import fs from "node:fs";
import path from "node:path";

/**
 * Devuelve la miniatura 320×320 de una portada de post si existe en
 * public/images/optimized/posts/thumbs/ (generada con `npm run thumbs`);
 * si no, devuelve la ruta original. Se evalúa en build (SSG).
 */
export const POST_THUMB_SIZE = 320;
const PREFIX = "/images/optimized/posts/";
const cache = new Map<string, string>();

export function postThumb(url: string | undefined | null): string {
  if (!url) return "";
  const hit = cache.get(url);
  if (hit) return hit;
  let result = url;
  if (url.startsWith(PREFIX) && !url.slice(PREFIX.length).includes("/")) {
    const name = path.parse(url).name;
    const thumb = `${PREFIX}thumbs/${name}.avif`;
    if (fs.existsSync(path.join(process.cwd(), "public", thumb))) result = thumb;
  }
  cache.set(url, result);
  return result;
}
