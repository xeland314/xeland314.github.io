// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ALTO, ANCHO, dibujarCuestionario, type Cuestionario } from "./cuestionario.fixture";
import { findSidebar } from "./sidebar";

async function buscar(c: Cuestionario) {
  const data = await dibujarCuestionario(c).ensureAlpha().raw().toBuffer();
  return findSidebar({ data: new Uint8ClampedArray(data), width: ANCHO, height: ALTO });
}

describe("findSidebar", () => {
  it.each<[string, Cuestionario]>([
    ["foto clara", { plancha: 0.78 }],
    ["foto azulada y oscura", { plancha: 0.78, fondo: "#6f93ad", tinta: "#22364a" }],
    ["foto pálida, casi sin contraste", { plancha: 0.78, fondo: "#fdfbf0", tinta: "#dedbd0" }],
    ["plancha cortada por el borde", { plancha: 0.94 }],
    ["foto que no llena la hoja", { plancha: 0.7, foto: 0.93, fondo: "#8fb0c4" }],
  ])("%s: corta entre la pregunta y la plancha", async (_, c) => {
    const { cut } = (await buscar(c))!;
    expect(cut).toBeLessThanOrEqual(c.plancha!);
    expect(cut).toBeGreaterThan(c.plancha! - 0.05);
  });

  it.each([-6, -3, 3, 6])("inclinada %i°: no deja casillas ni muerde la pregunta", async (giro) => {
    const { cut } = (await buscar({ plancha: 0.8, giro }))!;
    const r = (giro * Math.PI) / 180;
    // borde izquierdo de la plancha, en su punto más a la izquierda tras el giro
    const borde = Math.min(...[115, 528].map((y) =>
      0.5 + ((0.8 * ANCHO - ANCHO / 2) * Math.cos(r) - (y - ALTO / 2) * Math.sin(r)) / ANCHO));
    expect(cut).toBeLessThanOrEqual(borde + 0.005);
    expect(cut).toBeGreaterThan(0.66); // la pregunta llega a 0.65
  });

  it.each<[string, Cuestionario]>([
    ["página entera", {}],
    ["con el borde de la foto a la vista", { foto: 0.93, fondo: "#8fb0c4" }],
    ["inclinada", { giro: -4, fondo: "#8fb0c4" }],
  ])("sin plancha (%s): no recorta", async (_, c) => {
    expect(await buscar(c)).toBeNull();
  });

  it("hoja en blanco: no recorta", () => {
    expect(findSidebar({ data: new Uint8ClampedArray(200 * 100 * 4).fill(255), width: 200, height: 100 })).toBeNull();
  });
});
