import { readFile } from "node:fs/promises";
import type { Page } from "playwright-core";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { abrir, centroRojo, descargar, diferencia, dibujar, ESCANEO, vista } from "./ayuda";

const POSICIONES = {
  center: [0.5, 0.5],
  "top-left": [0.2, 0.14],
  "top-right": [0.8, 0.14],
  "bottom-left": [0.2, 0.86],
  "bottom-right": [0.8, 0.86],
};

describe("/marca-agua-pdf con un escaneo girado", () => {
  let sesion: Awaited<ReturnType<typeof abrir>>;
  let pagina: Page;
  const posicion = (v: string) => pagina.locator("select").first().selectOption(v);

  beforeAll(async () => {
    const marca = await sharp({ create: { width: 320, height: 160, channels: 3, background: "#dc0000" } })
      .extend({ top: 20, bottom: 20, left: 40, right: 40, background: "#ffffff" }).png().toBuffer();
    sesion = await abrir("/marca-agua-pdf/");
    pagina = sesion.pagina;
    await pagina.locator('input[accept*="pdf"]').setInputFiles(ESCANEO);
    await pagina.locator('input[accept="image/*"]').setInputFiles({ name: "marca.png", mimeType: "image/png", buffer: marca });
    await vi.waitFor(async () => expect(centroRojo(await vista(pagina))).not.toBeNull(), 8000);
  });
  afterAll(() => sesion?.navegador.close());

  it.each(Object.entries(POSICIONES))("%s: la marca sale en su sitio y la hoja se conserva", async (pos, [x, y]) => {
    await posicion(pos);
    const original = await dibujar(new Uint8Array(await readFile(ESCANEO)));
    const salida = await dibujar(await descargar(pagina, /Descargar PDF/));
    expect(salida).toHaveLength(4);
    salida.forEach((hoja, i) => {
      const c = centroRojo(hoja)!;
      expect(Math.abs(c.x - x)).toBeLessThan(0.05);
      expect(Math.abs(c.y - y)).toBeLessThan(0.05);
      expect(diferencia(hoja, original[i])).toBeLessThan(12); // incluye la propia marca
    });
  });

  it("al cambiar de posición muy rápido la vista queda en la última", async () => {
    for (let i = 0; i < 6; i++) {
      for (const v of ["top-left", "top-right", "bottom-right"]) {
        await posicion(v);
        await pagina.waitForTimeout(40);
      }
      await pagina.waitForTimeout(800);
      const c = centroRojo(await vista(pagina))!;
      expect(c.x).toBeGreaterThan(0.7);
      expect(c.y).toBeGreaterThan(0.7);
    }
    expect(sesion.errores).toEqual([]);
  });
});
