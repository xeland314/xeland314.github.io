/-!
# Corrección trapezoidal (`warp.ts`)

Las esquinas van como en el código: TL, TR, BR, BL, con `y` hacia abajo. El destino se normaliza
al cuadrado unidad (`s = x / dstW`, `t = y / dstH`).
-/
namespace Trapecio

structure Punto where
  x : Rat
  y : Rat

/-- Doble del área con signo de `abc`. Positiva si se gira en sentido horario en pantalla. -/
def giro (a b c : Punto) : Rat :=
  (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)

structure Cuad where
  tl : Punto
  tr : Punto
  br : Punto
  bl : Punto

namespace Cuad
variable (q : Cuad)

/-- Peso de cada esquina: el giro en la esquina opuesta. -/
def wTL : Rat := giro q.tr q.br q.bl
def wTR : Rat := giro q.br q.bl q.tl
def wBR : Rat := giro q.bl q.tl q.tr
def wBL : Rat := giro q.tl q.tr q.br

/-- Estrictamente convexo, recorrido TL → TR → BR → BL: en las cuatro esquinas se gira hacia el
mismo lado. -/
def Convexo : Prop := 0 < q.wTL ∧ 0 < q.wTR ∧ 0 < q.wBR ∧ 0 < q.wBL

/-- Lo mismo, pero recorrido al revés (la página sale en espejo). -/
def ConvexoEspejo : Prop := q.wTL < 0 ∧ q.wTR < 0 ∧ q.wBR < 0 ∧ q.wBL < 0

/-- Las dos diagonales parten el cuadrilátero en la misma área total. -/
theorem suma_pesos : q.wTL + q.wBR = q.wTR + q.wBL := by
  simp only [wTL, wTR, wBR, wBL, giro]; grind

/-- Denominador de la homografía destino → origen (`denom` en `warpImageData`). -/
def denom (s t : Rat) : Rat := q.wTL + (q.wTR - q.wTL) * s + (q.wBL - q.wTL) * t

/-- Numeradores de `sx` y `sy`. -/
def numX (s t : Rat) : Rat :=
  q.wTL * q.tl.x + (q.wTR * q.tr.x - q.wTL * q.tl.x) * s + (q.wBL * q.bl.x - q.wTL * q.tl.x) * t
def numY (s t : Rat) : Rat :=
  q.wTL * q.tl.y + (q.wTR * q.tr.y - q.wTL * q.tl.y) * s + (q.wBL * q.bl.y - q.wTL * q.tl.y) * t

/-! ## Es la homografía buscada: cada esquina del destino cae en la suya -/

theorem esquina_TL : q.denom 0 0 = q.wTL ∧ q.numX 0 0 = q.wTL * q.tl.x ∧
    q.numY 0 0 = q.wTL * q.tl.y := by
  simp only [denom, numX, numY]; grind

theorem esquina_TR : q.denom 1 0 = q.wTR ∧ q.numX 1 0 = q.wTR * q.tr.x ∧
    q.numY 1 0 = q.wTR * q.tr.y := by
  simp only [denom, numX, numY]; grind

theorem esquina_BL : q.denom 0 1 = q.wBL ∧ q.numX 0 1 = q.wBL * q.bl.x ∧
    q.numY 0 1 = q.wBL * q.bl.y := by
  simp only [denom, numX, numY]; grind

theorem esquina_BR : q.denom 1 1 = q.wBR ∧ q.numX 1 1 = q.wBR * q.br.x ∧
    q.numY 1 1 = q.wBR * q.br.y := by
  simp only [denom, numX, numY, wTL, wTR, wBR, wBL, giro]; grind

/-! ## Denominador y convexidad -/

/-- Un punto del destino mezcla las cuatro esquinas. -/
theorem denom_mezcla (s t : Rat) : q.denom s t =
    (1 - s) * (1 - t) * q.wTL + s * (1 - t) * q.wTR + s * t * q.wBR + (1 - s) * t * q.wBL := by
  have h := q.suma_pesos
  have : q.wBR = q.wTR + q.wBL - q.wTL := by grind
  rw [this]; simp only [denom]; grind

end Cuad

/-- Mezclar cuatro valores positivos con pesos de `[0,1]²` da un valor positivo. -/
theorem mezcla_pos {s t a b c d : Rat} (hs : 0 ≤ s) (hs' : s ≤ 1) (ht : 0 ≤ t) (ht' : t ≤ 1)
    (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hd : 0 < d) :
    0 < (1 - s) * (1 - t) * a + s * (1 - t) * b + s * t * c + (1 - s) * t * d := by
  have lado : ∀ {r u v : Rat}, 0 ≤ r → r ≤ 1 → 0 < u → 0 < v → 0 < (1 - r) * u + r * v := by
    intro r u v h0 h1 hu hv
    have h1' : 0 ≤ 1 - r := by grind
    have p := Rat.mul_nonneg h1' (Rat.le_of_lt hu)
    have p' := Rat.mul_nonneg h0 (Rat.le_of_lt hv)
    by_cases h : r = 0
    · subst h; grind
    · have : 0 < r := by grind
      have := Rat.mul_pos this hv
      grind
  have arriba := lado hs hs' ha hb
  have abajo := lado hs hs' hd hc
  have := lado ht ht' arriba abajo
  grind

theorem le_div {a b d : Rat} (hd : 0 < d) (h : a * d ≤ b) : a ≤ b / d := by
  have i := Rat.inv_pos.2 hd
  have e : d * d⁻¹ = 1 := Rat.mul_inv_cancel _ (by grind)
  have := Rat.mul_le_mul_of_nonneg_right h (Rat.le_of_lt i)
  rw [Rat.div_def]; grind

theorem div_le {a b d : Rat} (hd : 0 < d) (h : b ≤ a * d) : b / d ≤ a := by
  have i := Rat.inv_pos.2 hd
  have e : d * d⁻¹ = 1 := Rat.mul_inv_cancel _ (by grind)
  have := Rat.mul_le_mul_of_nonneg_right h (Rat.le_of_lt i)
  rw [Rat.div_def]; grind

/-- Un segmento que cambia de signo pasa por cero. -/
theorem cruza {a b : Rat} (h : (0 ≤ a ∧ b ≤ 0) ∨ (a ≤ 0 ∧ 0 ≤ b)) :
    ∃ r, 0 ≤ r ∧ r ≤ 1 ∧ a + (b - a) * r = 0 := by
  by_cases e : a = b
  · exact ⟨0, by grind, by grind, by grind⟩
  · rcases h with h | h
    · have d : 0 < a - b := by grind
      refine ⟨a / (a - b), ?_, ?_, ?_⟩
      · exact le_div d (by grind)
      · exact div_le d (by grind)
      · have : a / (a - b) * (a - b) = a := Rat.div_mul_cancel (by grind)
        grind
    · have d : 0 < b - a := by grind
      refine ⟨(-a) / (b - a), ?_, ?_, ?_⟩
      · exact le_div d (by grind)
      · exact div_le d (by grind)
      · have : (-a) / (b - a) * (b - a) = -a := Rat.div_mul_cancel (by grind)
        grind

namespace Cuad
variable (q : Cuad)

theorem convexo_denom_pos (h : q.Convexo) {s t : Rat} (hs : 0 ≤ s) (hs' : s ≤ 1) (ht : 0 ≤ t)
    (ht' : t ≤ 1) : 0 < q.denom s t := by
  rw [denom_mezcla]
  exact mezcla_pos hs hs' ht ht' h.1 h.2.1 h.2.2.1 h.2.2.2

/-- **La convexidad es exactamente la condición.** El denominador no se anula en ningún punto de la
imagen de salida si y solo si el cuadrilátero es estrictamente convexo (al derecho o en espejo). -/
theorem denom_no_cero_iff :
    (∀ s t : Rat, 0 ≤ s → s ≤ 1 → 0 ≤ t → t ≤ 1 → q.denom s t ≠ 0) ↔
      q.Convexo ∨ q.ConvexoEspejo := by
  constructor
  · intro h
    have borde : ∀ a b : Rat, (∀ r, 0 ≤ r → r ≤ 1 → a + (b - a) * r ≠ 0) →
        (0 < a ∧ 0 < b) ∨ (a < 0 ∧ b < 0) := by
      intro a b hr
      by_cases c : (0 ≤ a ∧ b ≤ 0) ∨ (a ≤ 0 ∧ 0 ≤ b)
      · obtain ⟨r, h0, h1, e⟩ := cruza c
        exact absurd e (hr r h0 h1)
      · grind
    have hsum := q.suma_pesos
    have arriba := borde q.wTL q.wTR (fun r h0 h1 e => h r 0 h0 h1 (by grind) (by grind)
      (by simp only [denom]; grind))
    have izq := borde q.wTL q.wBL (fun r h0 h1 e => h 0 r (by grind) (by grind) h0 h1
      (by simp only [denom]; grind))
    have der := borde q.wTR q.wBR (fun r h0 h1 e => h 1 r (by grind) (by grind) h0 h1
      (by simp only [denom]; grind))
    simp only [Convexo, ConvexoEspejo]; grind
  · rintro (h | h) s t hs hs' ht ht' e
    · have := q.convexo_denom_pos h hs hs' ht ht'
      grind
    · obtain ⟨a, b, c, d⟩ := h
      have := mezcla_pos hs hs' ht ht' (a := -q.wTL) (b := -q.wTR) (c := -q.wBR) (d := -q.wBL)
        (by grind) (by grind) (by grind) (by grind)
      have m := q.denom_mezcla s t
      grind

/-- Si las cuatro esquinas están entre `lo` y `hi`, todo píxel leído también (en `x`; en `y` es
igual, `dentro_y`). La corrección de un trapecio convexo nunca lee fuera de la página. -/
theorem dentro_x (h : q.Convexo) {lo hi s t : Rat} (hs : 0 ≤ s) (hs' : s ≤ 1) (ht : 0 ≤ t)
    (ht' : t ≤ 1) (a : lo ≤ q.tl.x ∧ q.tl.x ≤ hi) (b : lo ≤ q.tr.x ∧ q.tr.x ≤ hi)
    (c : lo ≤ q.br.x ∧ q.br.x ≤ hi) (d : lo ≤ q.bl.x ∧ q.bl.x ≤ hi) :
    lo ≤ q.numX s t / q.denom s t ∧ q.numX s t / q.denom s t ≤ hi := by
  have hd := q.convexo_denom_pos h hs hs' ht ht'
  have m := q.denom_mezcla s t
  have mx : q.numX s t = (1 - s) * (1 - t) * q.wTL * q.tl.x + s * (1 - t) * q.wTR * q.tr.x +
      s * t * q.wBR * q.br.x + (1 - s) * t * q.wBL * q.bl.x := by
    have e := q.esquina_BR.2.1
    simp only [numX] at e ⊢; grind
  have s1 : 0 ≤ 1 - s := by grind
  have t1 : 0 ≤ 1 - t := by grind
  have pa := Rat.mul_nonneg (Rat.mul_nonneg s1 t1) (Rat.le_of_lt h.1)
  have pb := Rat.mul_nonneg (Rat.mul_nonneg hs t1) (Rat.le_of_lt h.2.1)
  have pc := Rat.mul_nonneg (Rat.mul_nonneg hs ht) (Rat.le_of_lt h.2.2.1)
  have pd := Rat.mul_nonneg (Rat.mul_nonneg s1 ht) (Rat.le_of_lt h.2.2.2)
  constructor
  · apply le_div hd; rw [m, mx]
    have := Rat.mul_le_mul_of_nonneg_left a.1 pa
    have := Rat.mul_le_mul_of_nonneg_left b.1 pb
    have := Rat.mul_le_mul_of_nonneg_left c.1 pc
    have := Rat.mul_le_mul_of_nonneg_left d.1 pd
    grind
  · apply div_le hd; rw [m, mx]
    have := Rat.mul_le_mul_of_nonneg_left a.2 pa
    have := Rat.mul_le_mul_of_nonneg_left b.2 pb
    have := Rat.mul_le_mul_of_nonneg_left c.2 pc
    have := Rat.mul_le_mul_of_nonneg_left d.2 pd
    grind

/-- Cambiar `x` por `y` en todas las esquinas y recorrer al revés. -/
def traspuesto : Cuad :=
  ⟨⟨q.tl.y, q.tl.x⟩, ⟨q.bl.y, q.bl.x⟩, ⟨q.br.y, q.br.x⟩, ⟨q.tr.y, q.tr.x⟩⟩

theorem traspuesto_pesos : q.traspuesto.wTL = q.wTL ∧ q.traspuesto.wTR = q.wBL ∧
    q.traspuesto.wBR = q.wBR ∧ q.traspuesto.wBL = q.wTR := by
  simp only [traspuesto, wTL, wTR, wBR, wBL, giro]; grind

theorem dentro_y (h : q.Convexo) {lo hi s t : Rat} (hs : 0 ≤ s) (hs' : s ≤ 1) (ht : 0 ≤ t)
    (ht' : t ≤ 1) (a : lo ≤ q.tl.y ∧ q.tl.y ≤ hi) (b : lo ≤ q.tr.y ∧ q.tr.y ≤ hi)
    (c : lo ≤ q.br.y ∧ q.br.y ≤ hi) (d : lo ≤ q.bl.y ∧ q.bl.y ≤ hi) :
    lo ≤ q.numY s t / q.denom s t ∧ q.numY s t / q.denom s t ≤ hi := by
  obtain ⟨e1, e2, e3, e4⟩ := q.traspuesto_pesos
  have hc : q.traspuesto.Convexo := by
    simp only [Convexo] at h ⊢; grind
  have r := q.traspuesto.dentro_x hc (s := t) (t := s) ht ht' hs hs' a d c b
  have en : q.traspuesto.numX t s = q.numY s t := by
    simp only [numX, numY, e1, e2, e4]; simp only [traspuesto]; grind
  have ed : q.traspuesto.denom t s = q.denom s t := by
    simp only [denom, e1, e2, e4]; grind
  rwa [en, ed] at r

end Cuad

/-! ## Por qué `moveQuadCorner` exige convexidad

Limitar cada esquina a `[0,1]` no basta. -/

/-- Arrastrar BR por encima de TR: dos lados se cruzan y el denominador se anula dentro. -/
theorem cruzado_falla :
    let q : Cuad := ⟨⟨1/10, 1/10⟩, ⟨9/10, 9/10⟩, ⟨9/10, 1/10⟩, ⟨1/10, 9/10⟩⟩
    ¬ q.Convexo ∧ q.denom (1/2) (1/2) = 0 := by
  simp only [Cuad.Convexo, Cuad.denom, Cuad.wTL, Cuad.wTR, Cuad.wBR, Cuad.wBL, giro]; grind

/-- Meter BR hacia dentro: cóncavo, y también se anula. -/
theorem concavo_falla :
    let q : Cuad := ⟨⟨0, 0⟩, ⟨1, 0⟩, ⟨1/4, 1/4⟩, ⟨0, 1⟩⟩
    ¬ q.Convexo ∧ q.denom (1/3) (1/3) = 0 := by
  simp only [Cuad.Convexo, Cuad.denom, Cuad.wTL, Cuad.wTR, Cuad.wBR, Cuad.wBL, giro]; grind

/-! ## Área en `detectTrapezoidQuad` -/

/-- Área de un cuadrilátero convexo (fórmula de los cordones), como en `quadArea`. -/
def area (q : Cuad) : Rat := (q.wTL + q.wBR) / 2

/-- Lo que calculaba antes el código (sin el valor absoluto). -/
def areaAnterior (q : Cuad) : Rat :=
  (q.tr.x - q.tl.x) * (q.bl.y - q.tl.y) - (q.bl.x - q.tl.x) * (q.tr.y - q.tl.y)
    + (q.br.x - q.tr.x) * (q.br.y - q.tr.y)

/-- Con los bordes de arriba y abajo horizontales y el izquierdo y el derecho simétricos, acertaba. -/
theorem area_simetrica (c a b y₀ y₁ : Rat) :
    let q : Cuad := ⟨⟨c - a, y₀⟩, ⟨c + a, y₀⟩, ⟨c + b, y₁⟩, ⟨c - b, y₁⟩⟩
    areaAnterior q = area q := by
  simp only [areaAnterior, area, Cuad.wTL, Cuad.wBR, giro]; grind

/-- En general no: aquí el área es 0.6 y el código obtenía 0.2, menos del mínimo de 0.35. -/
theorem area_falla :
    let q : Cuad := ⟨⟨0, 0⟩, ⟨1, 0⟩, ⟨1/5, 1⟩, ⟨0, 1⟩⟩
    q.Convexo ∧ area q = 3/5 ∧ areaAnterior q = 1/5 := by
  simp only [areaAnterior, area, Cuad.Convexo, Cuad.wTL, Cuad.wTR, Cuad.wBR, Cuad.wBL, giro]; grind

end Trapecio
