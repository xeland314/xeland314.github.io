import { describe, expect, it } from "vitest";
import {
  conSigno, formatearTablero, leerTablero, mod7, posicionHueco, resolver,
} from "./estrategias";

describe("aritmética módulo 7", () => {
  it("da la vuelta en ambos sentidos", () => {
    expect([7, 8, -1, -7, -8].map(mod7)).toEqual([0, 1, 6, 0, 6]);
  });
  it("lee los saltos por el camino corto", () => {
    expect([0, 3, 4, 6].map(conSigno)).toEqual([0, 3, -3, -1]);
  });
});

describe("leerTablero", () => {
  it.each([
    ["d01d12d2?", "fila"],
    ["d01d12/d23d??", "matriz"],
    ["d01/d12d??", "cascada"],
    ["circular:d01d12d??", "circular"],
  ])("deduce la forma de %s", (texto, forma) => {
    const t = leerTablero(texto);
    expect(t.forma).toBe(forma);
    expect(leerTablero(formatearTablero(t))).toEqual(t);
  });
  it("tolera espacios y mayúsculas", () => {
    expect(formatearTablero(leerTablero(" D01 d12 "))).toBe("d01d12");
  });
  it.each(["", "abc", "d01x", "d89", "espiral:d01", "matriz:d01/d12d23", "circular:d01/d12"])(
    "rechaza «%s»", (texto) => expect(() => leerTablero(texto)).toThrow(),
  );
  it("exige una sola incógnita", () => {
    expect(() => posicionHueco(leerTablero("d01d??d??"))).toThrow(/exactamente una/);
    expect(() => resolver("d01d12/d23d34")).toThrow(/incógnita/);
  });
});

describe("resolver", () => {
  it.each([
    ["d01d12d23", "d34", "desplazamiento constante"],
    ["d12d03d64", "d55", "desplazamiento constante"],
    ["d01d23d45", "d60", "desplazamiento constante"],
    ["d01d12d??d34", "d23", "desplazamiento constante"],
    ["d??d12d23d34", "d01", "desplazamiento constante"],
    ["d11d12d23d35", "d51", "serie aditiva"],
    ["d00d11d22d00d11d22", "d00", "bloque repetido"],
    ["d25d52d25d52", "d25", "bloque repetido"],
    ["d00d11d11d22", "d22", "saltos alternados"],
    ["d13d26d45", "d13", "progresión geométrica"],
    ["d01d56d13d44d25d32", "d30", "dos series intercaladas"],
    ["d02d23d34d45", "d56", "encadenado"],
    ["d06d15d24/d15d24d33/d24d33d??", "d42", "desplazamiento constante"],
    ["d12d23d35/d31d12d43/d22d14d??", "d36", "operación entre fichas"],
    ["circular:d12d30d45d54d36d??", "d21", "fichas opuestas"],
    ["cascada:d01/d12d23/d34d45d??", "d56", "desplazamiento constante"],
  ])("%s → %s (%s)", (notacion, respuesta, regla) => {
    const r = resolver(notacion);
    expect(r.estado).toBe("resuelta");
    expect(r.respuesta).toBe(respuesta);
    expect(r.hallazgos[0].regla).toBe(regla);
  });

  it("muestra las reglas alternativas, de más simple a más compleja", () => {
    const r = resolver("d00d11d11d22");
    expect(r.hallazgos.map((h) => h.ficha.join(""))).toEqual(["22", "33"]);
    expect(r.hallazgos[1].regla).toBe("serie aditiva");
  });
  it("no adivina con pocas fichas ni sin regla", () => {
    expect(resolver("d01d12").estado).toBe("por_revisar");
    expect(resolver("d01d35d11d64").estado).toBe("por_revisar");
  });
  it("detecta el círculo que no cierra: 6 fichas con salto constante", () => {
    const r = resolver("circular:d01d12d23d34d45d??");
    expect(r.estado).toBe("por_revisar");
    expect(r.motivo).toMatch(/ambiguo/);
    expect(resolver("circular:d01d12d23d34d45d56d??").respuesta).toBe("d60");
  });
  it("respeta la mitad visible de la incógnita", () => {
    expect(resolver("d00d11d11d22d3?").respuesta).toBe("d33");
  });
  it("explica la vuelta módulo 7 en la cuenta", () => {
    expect(resolver("d13d35d50").hallazgos[0].cuentas).toEqual(["5 + 2 = 7 → 7 − 7 = 0", "0 + 2 = 2"]);
    expect(resolver("d12d01d60").hallazgos[0].cuentas[1]).toBe("0 − 1 = −1 → −1 + 7 = 6");
  });
});
