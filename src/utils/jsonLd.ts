// Datos estructurados (schema.org) de cada página, deducidos de su ruta y de los datos del sitio.
import { blogs, posts, projects } from "../data/content";
import { PROFILE } from "../data/profile";
import { appForPath } from "../data/pwa-apps";
import { SOCIAL } from "../data/social";
import { STUDY_CASES } from "../components/study-cases/study-cases-data";

const SITE = "https://xeland314.github.io";
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;

type Node = Record<string, unknown>;

export interface JsonLdPage {
  pathname: string;
  /** URL canónica; sin ella (noindex) no se generan datos. */
  url?: string;
  title: string;
  description: string;
  image: string;
  lang: string;
}

const slash = (path: string) => path.replace(/\/*$/, "/");

const person = (lang: "es" | "en"): Node => ({
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Christopher Villamarín",
  alternateName: "xeland314",
  url: `${SITE}/`,
  jobTitle: lang === "en" ? "Backend engineer" : "Desarrollador backend",
  description: PROFILE[lang].seoDescription,
  address: { "@type": "PostalAddress", addressLocality: "Quito", addressCountry: "EC" },
  knowsLanguage: ["es", "en"],
  knowsAbout: ["Go", "Python", "Rust", "C", "Linux", "OCR", "Local-first software"],
  sameAs: SOCIAL.map((s) => s.url),
});

function pageNodes({ pathname, url, title, description, image, lang }: JsonLdPage): Node[] | null {
  const path = slash(pathname);
  const me = { "@id": PERSON_ID };
  const base = { url, description, inLanguage: lang, image: new URL(image, SITE).href };
  const article = (type: string, headline: string, extra: Node = {}): Node =>
    ({ "@type": type, headline, ...base, mainEntityOfPage: url, author: me, ...extra });

  if (path === "/" || path === "/en/") {
    return [
      { "@type": "WebSite", "@id": WEBSITE_ID, url: `${SITE}/`, name: "Christopher Villamarín", alternateName: "xeland314", inLanguage: ["es", "en"], publisher: me },
      { "@type": "ProfilePage", url, name: title, description, inLanguage: lang, isPartOf: { "@id": WEBSITE_ID }, mainEntity: me },
    ];
  }

  const [, section, slug, rest] = path.split("/").filter(Boolean);
  if (slug && !rest) {
    if (section === "projects") {
      const p = projects.find((x) => x.slug === slug && x.lang === lang) ?? projects.find((x) => x.slug === slug);
      if (!p) return null;
      const common = { name: p.title, ...base, keywords: p.tags.join(", "), author: me };
      return [p.githubLink
        ? { "@type": "SoftwareSourceCode", ...common, codeRepository: p.githubLink }
        : { "@type": "CreativeWork", ...common }];
    }
    if (section === "posts") {
      const p = posts.find((x) => x.isPublished && slash(x.url) === path);
      return p ? [article("TechArticle", p.title)] : null;
    }
    if (section === "blogs") {
      const b = blogs.find((x) => x.isPublished && slash(x.url) === path);
      return b ? [article("BlogPosting", b.title, b.pubDate ? { datePublished: b.pubDate.toISOString().slice(0, 10) } : {})] : null;
    }
    if (section === "study-cases") {
      const c = STUDY_CASES.find((x) => x.slug === slug);
      return c ? [article("Article", c.client, { about: { "@type": "Organization", name: c.client, url: c.liveUrl } })] : null;
    }
  }

  // Solo la portada de cada mini app, no sus páginas internas
  const app = appForPath(path);
  if (app && path === `/${app.slug}/`) {
    return [{
      "@type": "WebApplication", name: app.name, ...base,
      applicationCategory: "UtilitiesApplication", operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, author: me,
    }];
  }
  return null;
}

/** JSON listo para <script type="application/ld+json">, o undefined si la página no lo lleva. */
export function jsonLd(page: JsonLdPage): string | undefined {
  const nodes = page.url ? pageNodes(page) : null;
  if (!nodes) return undefined;
  const graph = [...nodes, person(page.lang === "en" ? "en" : "es")];
  // "<" escapado: un texto con "</script>" no puede cerrar la etiqueta
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}
