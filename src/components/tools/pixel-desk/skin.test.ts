import { describe, expect, it } from "vitest";
import { packDesign, parseDesigns, type CatDesign } from "./design";
import { Cells, readSkinMap, render, spreadSkin, type CatModel } from "./skin";
import catModel from "./cat-model.json";

const cells = new Cells(catModel as CatModel);
const cat = (d: Partial<CatDesign>): CatDesign =>
  ({ id: "a", name: "A", palette: Array(6).fill("#101010"), extra: ["#ff0000"], ov: {}, ...d });

/** Celda que se ve en el centro del lienzo, que mira a la altura 13 del gato. */
const seen = (yaw: number, pitch: number) => {
  const v = render(cells, "stand", yaw, pitch, 4, 200, 200);
  return v.cell[100 * 200 + 100];
};

describe("celdas del modelo", () => {
  it("cada una tiene su simétrica, y la de esta es ella", () => {
    let pairs = 0;
    for (let c = 0; c < cells.total; c++) {
      expect(cells.mirror(cells.mirror(c))).toBe(c);
      if (cells.mirror(c) !== c) pairs++;
    }
    expect(pairs).toBeGreaterThan(cells.total / 2);
  });

  it("al girarlo se ve otro lado", () => {
    const sides = [seen(0, 0), seen(Math.PI / 2, 0), seen(Math.PI, 0), seen(0, 1.5)];
    expect(sides.every((c) => c >= 0)).toBe(true);
    expect(new Set(sides).size).toBe(4);
  });

  it("los dos perfiles son simétricos", () => {
    const at = (yaw: number, x: number) => render(cells, "stand", yaw, 0, 4, 200, 200).cell[90 * 200 + x];
    // La cabeza, 9 unidades por delante del centro: a la derecha en un perfil y a la izquierda en el otro.
    const cheek = at(Math.PI / 2, 136);
    expect(cheek).toBeGreaterThanOrEqual(0);
    expect(cells.mirror(cheek)).toBe(at(-Math.PI / 2, 63));
  });
});

describe("de la piel a los cuadros", () => {
  const frames = [{ x: 1, y: 0, w: 2, h: 1 }, { x: 0, y: 1, w: 2, h: 1 }];
  const face = 4 * 32 + 2;                              // frente, columna 2
  const rgba = [0, 0, 0, 0, 1, face, 3, 255, 0, 0, 0, 0, /**/ 1, face, 3, 255, 23, 0, 0, 255, 0, 0, 0, 0];
  const map = readSkinMap(rgba, 3, frames, cells);
  const cell = cells.at(0, 4, 2, 3);
  const roles = [new Uint8Array([0, 255]), new Uint8Array([0, 0])];

  it("lee el mapa horneado", () => {
    expect([...map[0]]).toEqual([cell, -1]);
    expect(map[1][0]).toBe(cell);
  });

  it("una celda pintada sale en todos los cuadros donde se ve; el retoque a mano manda", () => {
    expect(spreadSkin(cat({ skin: { [cell]: 7 } }), map, frames, roles).ov).toEqual({ 0: [[0, 0, 7, 1]], 1: [[0, 0, 7, 1]] });
    expect(spreadSkin(cat({ skin: { [cell]: 7 }, ov: { 1: [[0, 0, 2]] } }), map, frames, roles).ov[1]).toEqual([[0, 0, 2]]);
  });

  it("guardar y volver a abrir conserva la piel sin convertirla en retoques", () => {
    const full = spreadSkin(cat({ skin: { [cell]: 7 }, ov: { 1: [[1, 0, 2]] } }), map, frames, roles);
    const [back] = parseDesigns(JSON.stringify(packDesign(full)));
    expect(back.skin).toEqual({ [cell]: 7 });
    expect(back.ov).toEqual({ 1: [[1, 0, 2]] });
  });

  it("descarta celdas y colores que no existen", () => {
    const [back] = parseDesigns(JSON.stringify({ ...packDesign(cat({})), skin: { 3: 8, x: 1, 4: 0, 5: 7 } }));
    expect(back.skin).toEqual({ 5: 7 });
  });
});
