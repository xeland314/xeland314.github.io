import type { ImageMetadata } from "astro";

// Portadas de las guías: en src/ (no en public/) para que <Image> genere tamaños adecuados.
const covers = import.meta.glob<{ default: ImageMetadata }>("../assets/posts/*.avif", { eager: true });

/** Portada a partir del nombre de archivo guardado en `image` (src/data/posts*.ts). */
export function postCover(file: string): ImageMetadata {
  const cover = covers[`../assets/posts/${file}`];
  if (!cover) throw new Error(`No existe la portada src/assets/posts/${file}`);
  return cover.default;
}
