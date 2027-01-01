import { readFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from "pdf-lib";
import sharp from "sharp";
import type { Locator, Page } from "playwright-core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { dibujarCuestionario } from "../src/components/tools/pdf-crop/cuestionario.fixture";
import { abrir, descargar, diferencia, dibujar, ESCANEO, TOLERANCIA, type Region } from "./ayuda";

describe("/recortar-pdf con un escaneo girado", () => {
  let sesion: Awaited<ReturnType<typeof abrir>>;
  let pagina: Page;
  const hoja = (n: number) => pagina.locator(`[data-page-idx="${n - 1}"]`);

  beforeEach(async () => {
    sesion = await abrir("/recortar-pdf/");
    pagina = sesion.pagina;
    await pagina.locator('input[accept*="pdf"]').first().setInputFiles(ESCANEO);
    await hoja(4).scrollIntoViewIfNeeded(); // las miniaturas se dibujan al acercarse a la pantalla
    await hoja(4).locator("img").first().waitFor();
  });
  afterEach(() => sesion.navegador.close());

  async function arrastrar(que: Locator, dx: number, dy: number) {
    await que.scrollIntoViewIfNeeded();
    const c = (await que.boundingBox())!;
    const [x, y] = [c.x + c.width / 2, c.y + c.height / 2];
    await pagina.mouse.move(x, y);
    await pagina.mouse.down();
    await pagina.mouse.move(x + dx, y + dy, { steps: 6 });
    await pagina.mouse.up();
  }
  const marco = (n: number): Promise<Region> =>
    hoja(n).locator("[data-crop-box]").evaluate((e) => {
      const { left, top, width, height } = (e as HTMLElement).style;
      const [x, y, w, h] = [left, top, width, height].map((v) => parseFloat(v) / 100);
      return { x, y, w, h };
    });

  it.each([false, true])("descarga lo que se ve en cada marco (otra hoja con trapecio: %s)", async (trapecio) => {
    await arrastrar(hoja(2).locator('[data-handle="n"]'), 0, 70);
    await arrastrar(hoja(3).locator('[data-handle="w"]'), 60, 0);
    await hoja(3).getByTitle("Rotar 90° horario").click();
    await hoja(4).getByTitle("Rotar 90° antihorario").click();
    if (trapecio) await hoja(1).getByRole("button", { name: /Trapecio/ }).click();
    const [m2, m3] = [await marco(2), await marco(3)];
    expect(m2.y).toBeGreaterThan(0.1);
    expect(m3.x).toBeGreaterThan(0.1);

    const salida = await dibujar(await descargar(pagina, /Descargar PDF/));
    const original = await dibujar(new Uint8Array(await readFile(ESCANEO)), { 3: 90, 4: -90 });
    // el trapecio recién puesto es un rectángulo con 5 % de margen
    const m1 = trapecio ? { x: 0.05, y: 0.05, w: 0.9, h: 0.9 } : undefined;
    expect(diferencia(salida[0], original[0], m1)).toBeLessThan(TOLERANCIA);
    expect(diferencia(salida[1], original[1], m2)).toBeLessThan(TOLERANCIA);
    expect(diferencia(salida[2], original[2], m3)).toBeLessThan(TOLERANCIA);
    expect(diferencia(salida[3], original[3])).toBeLessThan(TOLERANCIA);
    expect(sesion.errores).toEqual([]);
  });

  it("en una hoja girada el marco cubre la imagen", async () => {
    await hoja(3).getByTitle("Rotar 90° horario").click();
    await pagina.waitForTimeout(400); // transición CSS
    const img = (await hoja(3).locator("img").first().boundingBox())!;
    const caja = (await hoja(3).locator("[data-crop-box]").boundingBox())!;
    for (const k of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(img[k] - caja[k]), k).toBeLessThan(4);
    }
  });

  it("no deja cruzar las esquinas del trapecio", async () => {
    await hoja(1).getByRole("button", { name: /Trapecio/ }).click();
    await arrastrar(hoja(1).getByTitle(/Esquina 3 /), -600, -600);
    const puntos = (await hoja(1).locator("polygon").getAttribute("points"))!
      .split(" ").map((p) => p.split(",").map(Number));
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = [puntos[i], puntos[(i + 1) % 4], puntos[(i + 2) % 4]];
      expect((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])).toBeGreaterThan(0);
    }
  });
});

it("recorte inteligente: quita la plancha y la cámara, y deja enteras las hojas sin ellas", async () => {
  const hojas = [
    { plancha: 0.78 },
    {},
    { plancha: 0.8, giro: -4, fondo: "#8fb0c4" },
    { foto: 0.93, fondo: "#8fb0c4" },
  ];
  const doc = await PDFDocument.create();
  for (const h of hojas) {
    const png = await doc.embedPng(await dibujarCuestionario(h).png().toBuffer());
    doc.addPage([png.width, png.height]).drawImage(png);
  }
  const bytes = await doc.save();
  const { navegador, pagina, errores } = await abrir("/recortar-pdf/");
  try {
    await pagina.locator('input[accept*="pdf"]').first()
      .setInputFiles({ name: "cuestionario.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) });
    await pagina.locator('[data-page-idx="3"]').scrollIntoViewIfNeeded();
    await pagina.locator('[data-page-idx="3"] img').first().waitFor();
    await pagina.getByRole("button", { name: /Recorte inteligente/ }).click();
    await pagina.getByText(/2 pág con recorte/).waitFor();
    const original = await dibujar(bytes);
    const salida = await dibujar(await descargar(pagina, /Descargar PDF/));
    expect(salida).toHaveLength(4);
    // todas las hojas se dibujan con el mismo ancho: la proporción dice cuánto se conservó
    const ancho = salida.map((s, i) => original[i].alto / original[i].ancho / (s.alto / s.ancho));
    expect(ancho[0]).toBeGreaterThan(0.73);
    expect(ancho[0]).toBeLessThan(0.785);
    expect(ancho[2]).toBeGreaterThan(0.68);
    expect(ancho[2]).toBeLessThan(0.79);
    expect(ancho[1]).toBeCloseTo(1, 2);
    expect(ancho[3]).toBeCloseTo(1, 2);
    salida.forEach((s, i) =>
      expect(diferencia(s, original[i], { x: 0, y: 0, w: ancho[i], h: 1 })).toBeLessThan(TOLERANCIA));
    expect(errores).toEqual([]);
  } finally {
    await navegador.close();
  }
});

it("lo recortado no queda escondido en el archivo", async () => {
  // tres fotos de anchos distintos, para reconocerlas dentro del PDF descargado
  const doc = await PDFDocument.create();
  const fotos = await Promise.all([1810, 1820, 1830].map(async (width) => doc.embedJpg(
    await sharp({ create: { width, height: 1200, channels: 3, background: "#48a" } }).jpeg().toBuffer())));
  const hojas = fotos.map((foto) => {
    const hoja = doc.addPage([600, 400]);
    hoja.drawImage(foto, { x: 0, y: 0, width: 600, height: 400 });
    return hoja;
  });
  // como jsPDF: todas las páginas comparten la lista de imágenes, y la 2 enlaza a la 1
  const lista = doc.context.obj({});
  for (const h of hojas) {
    const suyas = h.node.Resources()!.lookup(PDFName.of("XObject")) as typeof lista;
    for (const [k, v] of suyas.entries()) lista.set(k, v);
  }
  const recursos = doc.context.register(doc.context.obj({ XObject: lista }));
  for (const h of hojas) h.node.set(PDFName.of("Resources"), recursos);
  hojas[1].node.set(PDFName.of("Annots"), doc.context.obj([
    { Type: "Annot", Subtype: "Link", Rect: [0, 0, 50, 50], Dest: [hojas[0].ref, "Fit"] },
  ]));
  const bytes = await doc.save();

  const { navegador, pagina, errores } = await abrir("/recortar-pdf/");
  try {
    await pagina.locator('input[accept*="pdf"]').first()
      .setInputFiles({ name: "fotos.pdf", mimeType: "application/pdf", buffer: Buffer.from(bytes) });
    const hoja = pagina.locator('[data-page-idx="0"]');
    await pagina.locator('[data-page-idx="2"] img').first().waitFor();
    await hoja.locator('[data-handle="e"]').scrollIntoViewIfNeeded();
    const c = (await hoja.locator('[data-handle="e"]').boundingBox())!;
    await pagina.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
    await pagina.mouse.down();
    await pagina.mouse.move(c.x + c.width / 2 - 80, c.y + c.height / 2, { steps: 6 });
    await pagina.mouse.up();

    const salida = await PDFDocument.load(await descargar(pagina, /Descargar PDF/));
    const anchos = salida.context.enumerateIndirectObjects()
      .filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"))
      .map(([, o]) => ((o as PDFRawStream).dict.lookup(PDFName.of("Width")) as PDFNumber).asNumber())
      .sort((a, b) => a - b);
    expect(anchos).toHaveLength(3);
    expect(anchos.slice(1)).toEqual([1820, 1830]); // intactas; la de 1810 ya no está
    const [recortada, entera] = salida.getPages();
    expect(recortada.getMediaBox()).toEqual(recortada.getCropBox());
    expect(recortada.getWidth()).toBeLessThan(560);
    expect(recortada.getHeight()).toBeCloseTo(400, 0);
    expect(anchos[0] / recortada.getWidth()).toBeCloseTo(1810 / 600, 1); // misma nitidez que la foto
    expect(entera.getSize()).toEqual({ width: 600, height: 400 });
    expect(errores).toEqual([]);
  } finally {
    await navegador.close();
  }
});
