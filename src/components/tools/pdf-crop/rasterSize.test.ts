import { describe, expect, it } from "vitest";
import { rasterLongSide } from "./rasterSize";

describe("rasterLongSide", () => {
  it.each([
    ["escaneo: conserva sus píxeles", 842, 3000, 3000],
    ["texto en A5: 200 ppp", 595, 0, 1653],
    ["logo pequeño: manda el texto", 595, 120, 1653],
    ["página enorme sin imágenes", 5000, 0, 2200],
    ["foto enorme: no pasa del límite", 842, 9000, 4000],
  ])("%s", (_, puntos, imagen, esperado) => expect(rasterLongSide(puntos, imagen)).toBe(esperado));
});
