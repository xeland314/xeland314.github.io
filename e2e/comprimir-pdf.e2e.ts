import { readFile } from "node:fs/promises";
import type { Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { abrir, abrirZip, descargar, diferencia, dibujar, ESCANEO, TOLERANCIA, vista, zipDeEscaneos, type Imagen } from "./ayuda";

const NIVELES = ["low", "medium", "high", "extreme"];

describe("/comprimir-pdf con un escaneo girado", () => {
  let sesion: Awaited<ReturnType<typeof abrir>>;
  let pagina: Page;
  let original: Imagen[];

  beforeAll(async () => {
    original = await dibujar(new Uint8Array(await readFile(ESCANEO)));
    sesion = await abrir("/comprimir-pdf/");
    pagina = sesion.pagina;
    await pagina.locator('input[type="file"]').first().setInputFiles(ESCANEO);
    await vistaEs(0);
  });
  afterAll(() => sesion?.navegador.close());

  /** Espera a que la vista previa muestre esa hoja. */
  const vistaEs = (i: number) =>
    vi.waitFor(async () => expect(diferencia(await vista(pagina), original[i])).toBeLessThan(2), 8000);
  const nivel = (i: number) => pagina.locator("button.text-left").nth(i).click();

  it.each(NIVELES.map((n, i) => [n, i] as const))("nivel %s: conserva las cuatro hojas", async (_, i) => {
    await nivel(i);
    const salida = await dibujar(await descargar(pagina, /Descargar PDF/));
    expect(salida).toHaveLength(4);
    salida.forEach((h, k) => expect(diferencia(h, original[k])).toBeLessThan(TOLERANCIA));
  });

  it("la vista comprimida muestra la hoja, con la pérdida de cada nivel", async () => {
    const limpia = await vista(pagina);
    for (const i of NIVELES.keys()) {
      await nivel(i);
      await pagina.getByRole("button", { name: /Previsualizar/ }).click();
      await pagina.waitForTimeout(1200);
      const v = await vista(pagina);
      expect(v.ancho, NIVELES[i]).toBeGreaterThan(300);
      expect(diferencia(v, original[0]), NIVELES[i]).toBeLessThan(TOLERANCIA);
      // «low» no toca la imagen; los demás pasan por JPEG
      expect(Buffer.from(v.rgba).equals(Buffer.from(limpia.rgba)), NIVELES[i]).toBe(i === 0);
    }
  });

  it("al pasar hojas muy rápido queda la última", async () => {
    for (let i = 0; i < 3; i++) await pagina.getByRole("button", { name: /Siguiente/ }).click({ delay: 10 });
    await vistaEs(3);
    await pagina.waitForTimeout(600);
    await vistaEs(3);
    expect(sesion.errores).toEqual([]);
  });
});

it("/comprimir-pdf con un ZIP: devuelve otro ZIP con cada PDF comprimido", async () => {
  const original = await dibujar(new Uint8Array(await readFile(ESCANEO)));
  const { navegador, pagina, errores } = await abrir("/comprimir-pdf/");
  try {
    await pagina.locator('input[type="file"]').first().setInputFiles(await zipDeEscaneos());
    const archivos = await abrirZip(await descargar(pagina, /Descargar ZIP/));
    expect(archivos.map(([n]) => n)).toEqual([
      expect.stringMatching(/dos-comprimido-\w+\.pdf$/), expect.stringMatching(/uno-comprimido-\w+\.pdf$/),
    ]);
    for (const [nombre, pdf] of archivos) {
      const hojas = await dibujar(pdf);
      expect(hojas, nombre).toHaveLength(4);
      hojas.forEach((h, k) => expect(diferencia(h, original[k]), nombre).toBeLessThan(TOLERANCIA));
    }
    expect(errores).toEqual([]);
  } finally {
    await navegador.close();
  }
});
