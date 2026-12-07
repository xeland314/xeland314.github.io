// Nombre de view transition único por página (p. ej. "blog-date-es-blogs-mi-post").
// Un mismo transition:name repetido en una lista rompe la transición de ClientRouter
// ("Unexpected duplicate view-transition-name").
export function transitionName(prefix: string, url: string): string {
  const path = new URL(url, "https://x.invalid").pathname;
  const slug = path.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return `${prefix}-${slug || "index"}`;
}
