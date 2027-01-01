import { readFile } from "node:fs/promises";
import type { Page } from "playwright-core";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { abrir, abrirZip, centroRojo, descargar, diferencia, dibujar, ESCANEO, vista, zipDeEscaneos } from "./ayuda";

const POSICIONES = {
  center: [0.5, 0.5],
  "top-left": [0.2, 0.14],
  "top-right": [0.8, 0.14],
  "bottom-left": [0.2, 0.86],
  "bottom-right": [0.8, 0.86],
};

const imagenMarca = async () => ({
  name: "marca.png",
  mimeType: "image/png",
  buffer: await sharp({ create: { width: 320, height: 160, channels: 3, background: "#dc0000" } })
    .extend({ top: 20, bottom: 20, left: 40, right: 40, background: "#ffffff" }).png().toBuffer(),
});

describe("/marca-agua-pdf con un escaneo girado", () => {
  let sesion: Awaited<ReturnType<typeof abrir>>;
  let pagina: Page;
  const posicion = (v: string) => pagina.locator("select").first().selectOption(v);

  beforeAll(async () => {
    sesion = await abrir("/marca-agua-pdf/");
    pagina = sesion.pagina;
    await pagina.locator('input[accept*="pdf"]').setInputFiles(ESCANEO);
    await pagina.locator('input[accept="image/*"]').setInputFiles(await imagenMarca());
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

  it("mosaico: la marca se reparte por toda la hoja", async () => {
    await posicion("center");
    const [una] = await dibujar(await descargar(pagina, /Descargar PDF/));
    await posicion("tile");
    const salida = await dibujar(await descargar(pagina, /Descargar PDF/));
    expect(salida).toHaveLength(4);
    for (const hoja of salida) {
      const c = centroRojo(hoja)!;
      expect(Math.abs(c.x - 0.5)).toBeLessThan(0.06);
      expect(Math.abs(c.y - 0.5)).toBeLessThan(0.06);
      expect(c.area).toBeGreaterThan(centroRojo(una)!.area * 2);
      // hay marca en cada cuadrante, no solo en el centro
      const { ancho, alto, rgba } = hoja;
      const cuadrantes = [0, 0, 0, 0];
      for (let p = 0; p < rgba.length; p += 4) {
        if (rgba[p] - rgba[p + 1] < 25) continue;
        const x = (p / 4) % ancho, y = Math.floor(p / 4 / ancho);
        cuadrantes[(x < ancho / 2 ? 0 : 1) + (y < alto / 2 ? 0 : 2)]++;
      }
      expect(Math.min(...cuadrantes) / (ancho * alto)).toBeGreaterThan(0.03);
    }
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

it("/marca-agua-pdf con un ZIP: devuelve otro ZIP con todo marcado", async () => {
  const { navegador, pagina, errores } = await abrir("/marca-agua-pdf/");
  try {
    await pagina.locator('input[accept*="pdf"]').setInputFiles(await zipDeEscaneos());
    await pagina.locator('input[accept="image/*"]').setInputFiles(await imagenMarca());
    await pagina.locator("select").first().selectOption("top-left");
    const archivos = await abrirZip(await descargar(pagina, /Descargar ZIP/));
    expect(archivos.map(([n]) => n)).toEqual([
      expect.stringMatching(/dos-marca\.pdf$/), expect.stringMatching(/uno-marca\.pdf$/),
    ]);
    for (const [nombre, pdf] of archivos) {
      const hojas = await dibujar(pdf);
      expect(hojas, nombre).toHaveLength(4);
      for (const hoja of hojas) {
        const c = centroRojo(hoja)!;
        expect(c.x, nombre).toBeLessThan(0.3);
        expect(c.y, nombre).toBeLessThan(0.3);
      }
    }
    expect(errores).toEqual([]);
  } finally {
    await navegador.close();
  }
});
