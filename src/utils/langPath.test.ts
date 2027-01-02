import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { otherLangPath, SPANISH_ONLY_PROJECTS } from "./langPath";

describe("otherLangPath", () => {
  it("cambia solo el idioma cuando el slug es el mismo", () => {
    expect(otherLangPath("/es/blogs/speedtest/")).toBe("/en/blogs/speedtest/");
    expect(otherLangPath("/en/projects/catsplash")).toBe("/es/projects/catsplash");
  });

  it.each([
    ["/es/blogs/tablas-de-cayley", "/en/blogs/cayley-tables"],
    ["/es/blogs/flashear-rom-zte-blade-a3-lite", "/en/blogs/flashing-zte-blade-a3-lite-rom"],
  ])("traduce el slug en ambos sentidos, con y sin barra final: %s", (es, en) => {
    expect(otherLangPath(es)).toBe(en);
    expect(otherLangPath(`${en}/`)).toBe(`${es}/`);
  });
});

describe("proyectos solo en español", () => {
  it("van al catálogo en inglés", () => {
    expect(otherLangPath("/es/projects/dominos/")).toBe("/en/projects/");
    expect(otherLangPath("/es/projects/image-rotator/")).toBe("/en/projects/image-rotator/");
  });

  it("la lista coincide con las páginas que hay", () => {
    const pages = (lang: string) => readdirSync(`src/pages/${lang}/projects`).map((f) => f.replace(".astro", ""));
    const en = pages("en");
    expect(pages("es").filter((p) => !en.includes(p)).sort()).toEqual([...SPANISH_ONLY_PROJECTS].sort());
  });
});
