// Transiciones entre páginas (encima del fundido de ClientRouter): el título o la portada de
// una tarjeta se convierte en el de su página de detalle, y al revés al volver.
// Las tarjetas marcan esos elementos con data-vt-title / data-vt-cover = URL del detalle.
// Los nombres se ponen solo al navegar y solo a la pareja que participa: así nunca se repiten
// y una tarjeta fuera de la vista no entra volando.
import { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from "astro:transitions/client";

type Kind = "cover" | "title";
type El = HTMLElement | SVGElement;
type Find = (doc: Document) => El | null | undefined;
interface Pair { name: string; from: Find; to: Find }

const DETAIL: Record<Kind, string> = { cover: "#canvas-target-post", title: "h1" };

const clean = (path: string) => path.replace(/\/+$/, "") || "/";

/** ¿Se ve al menos en parte? Cuenta también el recorte de carruseles y otros contenedores. */
function inView(el: Element): boolean {
  let { top, right, bottom, left } = el.getBoundingClientRect();
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflow === "visible") continue;
    const box = p.getBoundingClientRect();
    top = Math.max(top, box.top);
    right = Math.min(right, box.right);
    bottom = Math.min(bottom, box.bottom);
    left = Math.max(left, box.left);
  }
  return Math.min(right, innerWidth) - Math.max(left, 0) > 1 && Math.min(bottom, innerHeight) - Math.max(top, 0) > 1;
}

const card = (kind: Kind, url: URL): Find => (doc) =>
  [...doc.querySelectorAll<HTMLElement>(`[data-vt-${kind}]`)].find(
    (el) => clean(new URL(el.getAttribute(`data-vt-${kind}`)!, location.origin).pathname) === clean(url.pathname),
  );
const detail = (kind: Kind): Find => (doc) => doc.querySelector<HTMLElement>(DETAIL[kind]);
const cat: Find = (doc) => doc.querySelector<SVGElement>("[data-vt-cat]");

const named = new Set<El>();
function name(el: El, value: string) {
  el.style.setProperty("view-transition-name", value);
  if (value === "vt-title") {
    // la caja se ciñe al texto para que el título no se estire por el camino
    if (getComputedStyle(el).textAlign === "center") el.style.marginInline = "auto";
    el.style.width = "fit-content";
  }
  named.add(el);
}
function clear() {
  for (const el of named) for (const prop of ["view-transition-name", "width", "margin-inline"]) el.style.removeProperty(prop);
  named.clear();
}

let pairs: Pair[] = [];

document.addEventListener("astro:before-preparation", (event) => {
  if (!(event instanceof TransitionBeforePreparationEvent)) return;
  const load = event.loader;
  event.loader = async () => {
    await load();
    if (event.defaultPrevented || event.signal.aborted) return;
    clear();
    const candidates: Pair[] = [{ name: "vt-cat", from: cat, to: cat }];
    for (const kind of ["cover", "title"] as const) {
      candidates.push(
        { name: `vt-${kind}`, from: card(kind, event.to), to: detail(kind) },
        { name: `vt-${kind}`, from: detail(kind), to: card(kind, event.from) },
      );
    }
    pairs = [];
    for (const pair of candidates) {
      const el = pair.from(document);
      if (!el || !pair.to(event.newDocument) || !inView(el) || pairs.some((p) => p.name === pair.name)) continue;
      name(el, pair.name);
      pairs.push(pair);
    }
  };
});

document.addEventListener("astro:before-swap", (event) => {
  if (!(event instanceof TransitionBeforeSwapEvent)) return;
  const mine = pairs;
  // si otra navegación interrumpe a esta, los nombres ya son de la nueva
  const done = () => { if (pairs === mine) clear(); };
  event.viewTransition.finished.then(done, done);
});

// Aquí la página nueva ya está puesta y con su scroll restaurado
document.addEventListener("astro:after-swap", () => {
  named.clear();
  for (const pair of pairs) {
    const el = pair.to(document);
    if (el && inView(el)) name(el, pair.name);
  }
});
