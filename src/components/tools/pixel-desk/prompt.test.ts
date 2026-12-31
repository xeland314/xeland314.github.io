import { describe, it, expect } from "vitest";
import { parsePrompt, randomCat, toDesign } from "./prompt";
import { hexToRgb, PRESETS, type CatDesign } from "./design";

describe("parsePrompt", () => {
  it("entiende cuerpo, rayas y ojos en español", () => {
    const r = parsePrompt("un gato azul con rayas blancas y ojos verdes");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe("#4d7fd0"); // cuerpo azul
    expect(r!.palette[1]).toBe("#f4f1ea"); // rayas blancas
    expect(r!.palette[4]).toBe("#2f9e44"); // ojos verdes
    expect(r!.label).toContain("rayas");
  });

  it("ignora acentos (marrón, atigrado)", () => {
    const r = parsePrompt("gato marrón atigrado");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe("#8a5a3b");
  });

  it("«sin rayas» da un gato liso", () => {
    const r = parsePrompt("gato gris sin rayas");
    expect(r).not.toBeNull();
    expect(r!.solid).toBe(true);
    const d = toDesign(r!);
    expect(d.palette[1]).toBe(d.palette[0]);
  });

  it("entiende inglés", () => {
    const r = parsePrompt("a black cat with white belly and yellow eyes");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe("#26282c");
    expect(r!.palette[2]).toBe("#f4f1ea"); // panza blanca
    expect(r!.palette[4]).toBe("#f2c94c"); // ojos amarillos
  });

  it("reconoce razas", () => {
    const r = parsePrompt("quiero un siamés");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe(PRESETS[3].palette[0]);
    expect(r!.palette[4]).toBe(PRESETS[3].palette[4]); // ojos azules del siamés
  });

  it("el color del cuerpo manda sobre la raza", () => {
    const r = parsePrompt("un siamés verde");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe("#5da65a");
  });

  it("manchas usan el color mencionado", () => {
    const r = parsePrompt("gato blanco con manchas rosadas");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).toBe("#f4f1ea");
    expect(r!.palette[1]).toBe("#e88ab0");
  });

  it("el color de los ojos no se convierte en cuerpo", () => {
    const r = parsePrompt("gato con ojos azules");
    expect(r).not.toBeNull();
    expect(r!.palette[0]).not.toBe("#4d7fd0");
    expect(r!.palette[4]).toBe("#4dabf7");
  });

  it("devuelve null si no hay nada que entender", () => {
    expect(parsePrompt("hola mundo")).toBeNull();
    expect(parsePrompt("")).toBeNull();
  });
});

describe("randomCat", () => {
  it("es determinista con la misma semilla", () => {
    expect(randomCat(42).palette).toEqual(randomCat(42).palette);
  });

  it("produce hexes válidos y derivados coherentes", () => {
    for (let seed = 1; seed < 40; seed++) {
      const { palette } = randomCat(seed);
      for (const h of palette) {
        expect(h).toMatch(/^#[0-9a-f]{6}$/);
        for (const v of hexToRgb(h)) expect(v).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("toDesign", () => {
  it("conserva retoques al regenerar un gato existente", () => {
    const parsed = parsePrompt("gato naranja")!;
    const base: CatDesign = {
      id: "x1",
      name: "Viejo",
      palette: PRESETS[0].palette.slice(),
      extra: ["#123456"],
      ov: { 0: [[1, 2, 3]] },
    };
    const d = toDesign(parsed, base);
    expect(d.id).toBe("x1");
    expect(d.ov).toEqual(base.ov);
    expect(d.extra).toEqual(["#123456"]);
  });
});
