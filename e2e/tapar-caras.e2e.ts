import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { degrees, PDFDocument, PDFName, PDFNumber, PDFRawStream } from "pdf-lib";
import type { Page } from "playwright-core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abrir, descargar, dibujar, type Imagen, type Region } from "./ayuda";

/** Parte de una región que es negra pura, de 0 a 1. */
function negro({ ancho, alto, rgba }: Imagen, r: Region): number {
  let n = 0, total = 0;
  for (let y = Math.ceil(r.y * alto); y < Math.floor((r.y + r.h) * alto); y++) {
    for (let x = Math.ceil(r.x * ancho); x < Math.floor((r.x + r.w) * ancho); x++) {
      const p = (y * ancho + x) * 4;
      if (rgba[p] + rgba[p + 1] + rgba[p + 2] < 30) n++;
      total++;
    }
  }
  return n / total;
}

describe("tapar caras (opcional) en /recortar-pdf", () => {
  let sesion: Awaited<ReturnType<typeof abrir>>;
  let pagina: Page;
  const pedidos: string[] = [];
  const hoja = (n: number) => pagina.locator(`[data-page-idx="${n - 1}"]`);

  // 1: retrato pequeño, como una cámara web; 2: grande y de lado, como una cédula; 3: solo texto
  beforeEach(async () => {
    const doc = await PDFDocument.create();
    const retrato = await doc.embedJpg(await readFile(join(import.meta.dirname, "retrato.jpg")));
    const [ancho, alto] = [retrato.width, retrato.height];
    const p1 = doc.addPage([800, 566]);
    p1.drawText("Pregunta 1", { x: 60, y: 480 });
    p1.drawImage(retrato, { x: 660, y: 340, width: 100, height: (100 * alto) / ancho });
    const p2 = doc.addPage([800, 566]);
    p2.drawImage(retrato, { x: 720, y: 60, width: 420, height: (420 * alto) / ancho, rotate: degrees(90) });
    doc.addPage([800, 566]).drawText("Pregunta 3", { x: 60, y: 480 });
    sesion = await abrir("/recortar-pdf/");
    pagina = sesion.pagina;
    pedidos.length = 0;
    pagina.on("request", (r) => pedidos.push(r.url()));
    await pagina.locator('input[accept*="pdf"]').first()
      .setInputFiles({ name: "examen.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) });
    await hoja(3).locator("img").first().waitFor();
  });
  afterEach(() => sesion.navegador.close());

  it("si no se pide, no tapa nada ni descarga el detector", async () => {
    const salida = await PDFDocument.load(await descargar(pagina, /Descargar PDF/));
    expect(salida.getPageCount()).toBe(3);
    expect(await pagina.locator("[data-mask]").count()).toBe(0);
    expect(pedidos.filter((u) => /onnx|ort-wasm|detectFaces/.test(u))).toEqual([]);
  });

  it("tapa las caras, también de lado, y las borra del archivo", async () => {
    await pagina.getByRole("button", { name: /Tapar caras/ }).click();
    await pagina.getByText(/2 zonas tapadas en 2 pág/).waitFor();
    await hoja(1).getByTitle("Rotar 90° horario").click(); // la zona debe girar con la cara
    const bytes = await descargar(pagina, /Descargar PDF/);
    const [uno, dos, tres] = await dibujar(bytes);
    // cara de la Mona Lisa en la imagen: x 0.37-0.58, y 0.17-0.35 (de arriba abajo)
    const proporcion = 1431 / 960;
    const cara1 = { x: (660 + 37) / 800, y: (566 - 340 - 100 * proporcion * 0.83) / 566, w: 21 / 800, h: (100 * proporcion * 0.18) / 566 };
    expect(negro(uno, { x: 1 - cara1.y - cara1.h, y: cara1.x, w: cara1.h, h: cara1.w })).toBeGreaterThan(0.98);
    const h2 = 420 * proporcion;
    expect(negro(dos, { x: (720 - h2 * 0.83) / 800, y: (566 - 60 - 420 * 0.58) / 566, w: (h2 * 0.18) / 800, h: (420 * 0.21) / 566 })).toBeGreaterThan(0.98);
    expect(negro(dos, { x: 0, y: 0, w: 1, h: 1 })).toBeLessThan(0.5); // no tapa la hoja entera
    expect(negro(tres, { x: 0, y: 0, w: 1, h: 1 })).toBeLessThan(0.02);

    const anchos = (await PDFDocument.load(bytes)).context.enumerateIndirectObjects()
      .filter(([, o]) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"))
      .map(([, o]) => ((o as PDFRawStream).dict.lookup(PDFName.of("Width")) as PDFNumber).asNumber());
    expect(anchos).toHaveLength(2); // las dos páginas ya tapadas
    expect(anchos).not.toContain(420); // el retrato original no está
    expect(sesion.errores).toEqual([]);
  });

  it("a mano: añade, mueve, cambia de tamaño y quita zonas", async () => {
    await hoja(3).getByTitle(/Previsualizar a pantalla completa/).click();
    const zona = pagina.locator("[data-mask]:has([data-mask-resize])").first(); // la de la vista ampliada
    await pagina.getByRole("button", { name: /Tapar zona/ }).click();
    const arrastrar = async (que: typeof zona, dx: number, dy: number) => {
      const c = (await que.boundingBox())!;
      await pagina.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      await pagina.mouse.down();
      await pagina.mouse.move(c.x + c.width / 2 + dx, c.y + c.height / 2 + dy, { steps: 5 });
      await pagina.mouse.up();
    };
    const antes = (await zona.boundingBox())!;
    await arrastrar(zona, -100, 60);
    await arrastrar(pagina.locator("[data-mask-resize]"), 50, 30);
    const despues = (await zona.boundingBox())!;
    expect(despues.x - antes.x).toBeCloseTo(-100, -1);
    expect(despues.y - antes.y).toBeCloseTo(60, -1);
    expect(despues.width - antes.width).toBeCloseTo(50, -1);
    await pagina.getByRole("button", { name: /Tapar zona/ }).click();
    await pagina.getByRole("button", { name: "Destapar zona 2" }).click();
    await pagina.getByRole("button", { name: "Listo" }).click();
    await pagina.getByText(/1 zonas tapadas en 1 pág/).waitFor();
    const [, , tres] = await dibujar(await descargar(pagina, /Descargar PDF/));
    expect(negro(tres, { x: 0, y: 0, w: 1, h: 1 })).toBeGreaterThan(0.02);
    expect(sesion.errores).toEqual([]);
  });
});
