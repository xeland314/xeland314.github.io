/** Artículos cuyo slug cambia con el idioma: [español, inglés]. */
const TRANSLATED_SLUGS: [es: string, en: string][] = [
  ["tablas-de-cayley", "cayley-tables"],
  ["flashear-rom-zte-blade-a3-lite", "flashing-zte-blade-a3-lite-rom"],
];

/** Ruta equivalente en el otro idioma, para rutas que empiezan por /es o /en. */
export function otherLangPath(path: string): string {
  const toSpanish = path.startsWith("/en");
  const swapped = toSpanish ? path.replace("/en", "/es") : path.replace("/es", "/en");
  for (const [es, en] of TRANSLATED_SLUGS) {
    const [from, to] = toSpanish ? [en, es] : [es, en];
    if (swapped.includes(`/blogs/${from}`)) return swapped.replace(from, to);
  }
  return swapped;
}
