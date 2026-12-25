import { describe, expect, it } from "vitest";
import { CASOS, casosDisponibles, generarEjercicio } from "./ejercicios";
import { formatearFicha, resolver } from "./estrategias";
import { renderPregunta, renderTablero } from "./tablero";

const SEMILLAS = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);

describe.each(CASOS.map((c) => [c.id, c] as const))("caso %s", (id, caso) => {
  const ejercicios = SEMILLAS.map((s) => generarEjercicio({ caso: id }, s));

  it("el solver llega a la opción correcta por la regla prevista", () => {
    for (const e of ejercicios) {
      const r = resolver(e.notacion);
      expect(r.estado, e.notacion).toBe("resuelta");
      expect(r.hallazgos[0].regla).toBe(caso.regla);
      const correcta = e.opciones.find((o) => o.letra === e.correcta)!;
      expect(formatearFicha(correcta.ficha)).toBe(r.respuesta);
    }
  });

  it("ninguna opción falsa cumple otra regla ni se repite", () => {
    for (const e of ejercicios) {
      const validas = resolver(e.notacion).hallazgos.map((h) => formatearFicha(h.ficha));
      const fichas = e.opciones.map((o) => formatearFicha(o.ficha));
      expect(new Set(fichas).size).toBe(4);
      expect(fichas.filter((f) => validas.includes(f)), e.notacion).toHaveLength(1);
      expect(e.opciones.filter((o) => o.error)).toHaveLength(3);
      for (const f of fichas) expect(f).toMatch(/^d[0-6]{2}$/);
    }
  });

  it("cada cuenta termina en el valor que falta", () => {
    for (const e of ejercicios) {
      e.hallazgo.cuentas.forEach((c, k) => {
        if (c.includes("=") && !c.startsWith("es ")) {
          expect(Number(c.split("= ").pop()), `${e.notacion}: ${c}`).toBe(e.hallazgo.ficha[k]);
        }
      });
    }
  });
});

describe("generarEjercicio", () => {
  it("repite el ejercicio con la misma semilla, con o sin filtros", () => {
    const a = generarEjercicio({ forma: "matriz" }, 42);
    expect(generarEjercicio({ forma: "matriz" }, 42)).toEqual(a);
    expect(generarEjercicio({ caso: a.caso.id }, 42)).toEqual(a);
  });
  it("respeta los filtros y hay casos para cada forma", () => {
    for (const forma of ["fila", "matriz", "circular", "cascada"] as const) {
      expect(casosDisponibles({ forma }).length).toBeGreaterThan(0);
      expect(generarEjercicio({ forma }, 7).tablero.forma).toBe(forma);
    }
    expect(() => generarEjercicio({ forma: "cascada", dificultad: 1 }, 1)).toThrow();
  });
});

describe("dibujo del tablero", () => {
  const e = generarEjercicio({ caso: "circular-constante" }, 3);
  it("dibuja la incógnita y la oculta al revelar", () => {
    expect(renderTablero(e.tablero)).toContain("?</text>");
    expect(renderTablero(e.tablero, { revelar: e.hallazgo.ficha })).not.toContain("?</text>");
  });
  it("numera el recorrido", () => {
    const svg = renderTablero(e.tablero, { recorrido: e.hallazgo.recorrido });
    expect(svg).toContain(">7</text>");
  });
  it("la imagen de la pregunta no delata la respuesta", () => {
    const svg = renderPregunta(e.tablero, e.opciones);
    for (const l of "ABCD") expect(svg).toContain(`>${l}</text>`);
    expect(svg).not.toContain("NaN");
  });
});
