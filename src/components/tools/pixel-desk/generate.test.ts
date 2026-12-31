import { describe, it, expect, vi, beforeAll } from "vitest";
import type { CatDesign } from "./design";

// El generador corre en el navegador (fetch + FileReader); se simulan aquí.
class FakeFileReader {
  result = "data:image/png;base64,QUJD";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readAsDataURL() {
    queueMicrotask(() => this.onload && this.onload());
  }
}

beforeAll(() => {
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => ({}) })));
  vi.stubGlobal("FileReader", FakeFileReader);
});

describe("buildPetFile", () => {
  it("arma un standalone válido y auto-copiable", async () => {
    const { buildPetFile } = await import("./generate");
    const designs: CatDesign[] = [
      {
        id: "g1",
        name: "Michi",
        palette: ["#f1a449", "#c66624", "#f9e6c6", "#edc699", "#483025", "#9c9e8f"],
        extra: [],
        ov: { 0: [[1, 2, 3]] },
      },
      {
        id: "g2",
        name: "Gris<ño",
        palette: ["#9aa0a8", "#5f6570", "#e8eaee", "#c8ccd4", "#2f9e44", "#848a94"],
        extra: ["#ff5f57"],
        ov: {},
      },
    ];

    const html = await buildPetFile(designs);

    // estructura general
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html.endsWith("</html>\n")).toBe(true);
    expect(html).toContain("<html lang=\"es\">");
    expect(html).toContain("id=\"pd-canvas\"");
    expect(html).toContain("id=\"pd-gear\"");
    expect(html).toContain("Copiar el archivo");
    expect(html).toContain("Descargar (.html)");
    expect(html).toContain("Ver el código");

    // datos incrustados
    expect(html).toContain("window.PixelDeskData");
    expect(html).toContain("window.PixelDeskPet.init");
    expect(html).toContain("data:image/png;base64,QUJD");
    // el nombre con < va escapado, no rompe el script
    expect(html).toContain("\\u003c");

    // la captura propia (botón ⚙ → copiar el archivo) va primero en el boot
    const boot = html.lastIndexOf("<script>");
    const bootEnd = html.indexOf("</script>", boot);
    const bootSrc = html.slice(boot + 8, bootEnd);
    expect(bootSrc.trimStart().startsWith("window.__PET_SRC")).toBe(true);
    expect(bootSrc).toContain("document.documentElement.outerHTML");
    // y el boot es el último script del documento
    expect(html.indexOf("</body>", bootEnd)).toBeGreaterThan(boot);

    // cada script inline compila (sintaxis válida para navegadores viejos)
    const blocks = [...html.matchAll(/<script>\n?([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(blocks.length).toBe(4);
    for (const b of blocks) {
      expect(() => new Function(b)).not.toThrow();
    }

    // tamaño razonable para copiar y pegar
    expect(html.length).toBeGreaterThan(15_000);
  });
});
