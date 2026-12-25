import { describe, expect, it } from "vitest";
import { CASOS } from "./ejercicios";
import { resolver } from "./estrategias";
import { ESTRATEGIAS, GUIA_POR_REGLA } from "./guia";

const ids = ESTRATEGIAS.map((e) => e.id);

describe("guía de estrategias", () => {
  it.each(ESTRATEGIAS.map((e) => [e.id, e] as const))("el ejemplo de %s tiene una única respuesta", (_, e) => {
    const r = resolver(e.ejemplo);
    expect(r.motivo).toBeUndefined();
    expect(r.tablero.forma).toBe(e.forma);
    const caso = CASOS.find((c) => c.id === e.practica);
    if (e.practica) expect(caso).toBeDefined();
    if (caso) expect(r.hallazgos[0].regla).toBe(caso.regla);
  });
  it("todo caso y toda regla enlazan a una guía que existe", () => {
    for (const c of CASOS) expect(ids).toContain(c.guia);
    for (const g of Object.values(GUIA_POR_REGLA)) expect(ids).toContain(g);
  });
});
