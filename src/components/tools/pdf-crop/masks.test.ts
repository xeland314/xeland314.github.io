import { describe, expect, it } from "vitest";
import { addMasks, clampMask, maskFromView, maskToView } from "./masks";

const cara = { x: 0.1, y: 0.2, w: 0.3, h: 0.15 };
const cerca = (a: typeof cara, b: typeof cara) => {
  for (const k of ["x", "y", "w", "h"] as const) expect(a[k]).toBeCloseTo(b[k], 10);
};

describe("zonas tapadas", () => {
  it("al girar la página 90° horario, lo de arriba a la izquierda pasa arriba a la derecha", () => {
    cerca(maskToView(cara, 90), { x: 1 - 0.2 - 0.15, y: 0.1, w: 0.15, h: 0.3 });
  });
  it.each([0, 90, 180, 270] as const)("ida y vuelta con giro %i", (rot) => {
    cerca(maskFromView(maskToView(cara, rot), rot), cara);
  });
  it("el recuadro no sale de la página ni desaparece", () => {
    expect(clampMask({ x: 0.9, y: -0.3, w: 0.3, h: -1 })).toEqual({ x: 0.7, y: 0, w: 0.3, h: 0.01 });
  });
  it("buscar dos veces no duplica recuadros ni pierde los puestos a mano", () => {
    const mano = { x: 0.6, y: 0.6, w: 0.2, h: 0.2 };
    const una = addMasks([mano], [cara]);
    expect(addMasks(una, [cara])).toEqual([mano, cara]);
  });
});
