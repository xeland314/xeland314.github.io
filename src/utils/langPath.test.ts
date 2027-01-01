import { describe, expect, it } from "vitest";
import { otherLangPath } from "./langPath";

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
