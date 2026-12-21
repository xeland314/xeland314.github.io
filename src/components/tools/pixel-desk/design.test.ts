import { describe, it, expect } from "vitest";
import { PRESETS, designFrom, packDesign, parseDesigns, readDesign } from "./design";

const cat = { ...designFrom(PRESETS[0], "Azul"), extra: ["#00ff00"], ov: { 0: [[1, 2, 7], [3, 4, 0]] as [number, number, number][] } };

describe("archivos de gato", () => {
  it("va y vuelve sin perder nada", () => {
    const [back] = parseDesigns(JSON.stringify(packDesign(cat)));
    expect({ ...back, id: cat.id }).toEqual(cat);
  });

  it("lee listas y páginas generadas", () => {
    expect(parseDesigns(JSON.stringify([packDesign(cat), packDesign(cat)]))).toHaveLength(2);
    const web = `<script>\nwindow.PixelDeskDesigns = ${JSON.stringify([packDesign(cat)])};\n</script><p>[</p>`;
    expect(parseDesigns(web)[0].name).toBe("Azul");
  });

  it("en los gatos viejos la nariz toma el color de las rayas", () => {
    const { v: _v, ...old } = packDesign(cat);
    old.palette = ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"];
    expect(readDesign(old)!.palette[5]).toBe("#222222");
  });

  it("rechaza lo que no es un gato", () => {
    for (const t of ["", "hola", "{}", "[]", '{"palette":["#fff"]}', "null", JSON.stringify({ ...packDesign(cat), extra: ["red"] })]) {
      expect(parseDesigns(t)).toEqual([]);
    }
  });
});
