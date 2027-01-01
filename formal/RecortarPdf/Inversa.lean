import RecortarPdf.Trapecio
/-!
# Cómo obtiene `warp.ts` la homografía

`warpImageData` resuelve destino → origen con `h33 = 1`. Aquí se ve que esa matriz es única y que
siempre existe. Antes resolvía origen → destino e invertía: eso falla con algunos trapecios convexos.
-/
namespace Trapecio
namespace Cuad
variable (q : Cuad)

/-- Determinante de la homografía destino → origen: el producto de los cuatro pesos. -/
theorem determinante :
    let a := q.wTR * q.tr.x - q.wTL * q.tl.x
    let b := q.wBL * q.bl.x - q.wTL * q.tl.x
    let c := q.wTL * q.tl.x
    let d := q.wTR * q.tr.y - q.wTL * q.tl.y
    let e := q.wBL * q.bl.y - q.wTL * q.tl.y
    let f := q.wTL * q.tl.y
    let g := q.wTR - q.wTL
    let h := q.wBL - q.wTL
    let i := q.wTL
    a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
      = q.wTL * q.wTR * q.wBR * q.wBL := by
  have k : q.wBR = (q.tr.x - q.tl.x) * (q.bl.y - q.tl.y)
      - (q.bl.x - q.tl.x) * (q.tr.y - q.tl.y) := by
    simp only [wBR, giro]; grind
  rw [k]; grind

/-- Con un trapecio convexo la homografía destino → origen siempre se puede invertir. -/
theorem convexo_invertible (h : q.Convexo) : 0 < q.wTL * q.wTR * q.wBR * q.wBL :=
  Rat.mul_pos (Rat.mul_pos (Rat.mul_pos h.1 h.2.1) h.2.2.1) h.2.2.2

/-- **Unicidad.** Una matriz `m` cualquiera que lleve las esquinas del cuadrado a las del trapecio
(con denominadores `l₀ l₁ l₂ l₃`) tiene esos denominadores proporcionales a los pesos. Como sus
columnas salen de ellos, es la homografía de `denom`, `numX` y `numY` salvo un factor. -/
theorem unica {a b c d e f g h i l₀ l₁ l₂ l₃ : Rat}
    (x0 : c = l₀ * q.tl.x) (y0 : f = l₀ * q.tl.y) (z0 : i = l₀)
    (x1 : a + c = l₁ * q.tr.x) (y1 : d + f = l₁ * q.tr.y) (z1 : g + i = l₁)
    (x3 : b + c = l₃ * q.bl.x) (y3 : e + f = l₃ * q.bl.y) (z3 : h + i = l₃)
    (x2 : a + b + c = l₂ * q.br.x) (y2 : d + e + f = l₂ * q.br.y) (z2 : g + h + i = l₂) :
    l₀ * q.wBR = l₂ * q.wTL ∧ l₁ * q.wBR = l₂ * q.wTR ∧ l₃ * q.wBR = l₂ * q.wBL := by
  have sx : l₁ * q.tr.x + l₃ * q.bl.x - l₀ * q.tl.x = l₂ * q.br.x := by grind
  have sy : l₁ * q.tr.y + l₃ * q.bl.y - l₀ * q.tl.y = l₂ * q.br.y := by grind
  have sz : l₁ + l₃ - l₀ = l₂ := by grind
  clear x0 y0 z0 x1 y1 z1 x2 y2 z2 x3 y3 z3
  simp only [wTL, wTR, wBR, wBL, giro]
  refine ⟨?_, ?_, ?_⟩ <;> grind

end Cuad

/-- Las ocho ecuaciones que resuelve `getPerspectiveTransform(q, rectángulo W×H)`. -/
def Sistema (q : Cuad) (W H h0 h1 h2 h3 h4 h5 h6 h7 : Rat) : Prop :=
  let fila (p : Punto) (u v : Rat) : Prop :=
    p.x * h0 + p.y * h1 + h2 - p.x * u * h6 - p.y * u * h7 = u ∧
    p.x * h3 + p.y * h4 + h5 - p.x * v * h6 - p.y * v * h7 = v
  fila q.tl 0 0 ∧ fila q.tr W 0 ∧ fila q.br W H ∧ fila q.bl 0 H

/-- Trapecio cuyos lados izquierdo y derecho, prolongados, se cortan en la esquina `(0,0)` de la
página. Está en píxeles de una página de 1200×1600. -/
def radial : Cuad := ⟨⟨300, 800⟩, ⟨600, 400⟩, ⟨1200, 800⟩, ⟨600, 1600⟩⟩

theorem radial_convexo : radial.Convexo := by
  simp only [radial, Cuad.Convexo, Cuad.wTL, Cuad.wTR, Cuad.wBR, Cuad.wBL, giro]; grind

/-- **Ser convexo no bastaba para el código anterior**: el sistema no tiene solución, aunque la
homografía existe. Falla porque `h33` vale 0 y el código lo fijaba en 1. -/
theorem radial_sin_solucion (h0 h1 h2 h3 h4 h5 h6 h7 : Rat) :
    ¬ Sistema radial 1200 1600 h0 h1 h2 h3 h4 h5 h6 h7 := by
  simp only [Sistema, radial]; grind

/-- No es un caso aislado: si los dos lados se cortan en `(0,0)` (`bl = k·tl`, `br = m·tr`), no hay
solución para ningún tamaño de salida. -/
theorem lados_al_origen_sin_solucion {q : Cuad} {k W H : Rat} (hW : W ≠ 0) (hk : k ≠ 1)
    (bx : q.bl.x = k * q.tl.x) (by' : q.bl.y = k * q.tl.y)
    (h0 h1 h2 h3 h4 h5 h6 h7 : Rat) (m : Rat) (hm : m ≠ 1)
    (rx : q.br.x = m * q.tr.x) (ry : q.br.y = m * q.tr.y) :
    ¬ Sistema q W H h0 h1 h2 h3 h4 h5 h6 h7 := by
  intro ⟨⟨a, _⟩, ⟨b, _⟩, ⟨c, _⟩, ⟨d, _⟩⟩
  rw [bx, by'] at d
  rw [rx, ry] at c
  have e2 : (k - 1) * h2 = 0 := by grind
  have h2z : h2 = 0 := by
    rcases Rat.mul_eq_zero.1 e2 with h | h
    · grind
    · exact h
  have eW : (m - 1) * W = 0 := by grind
  rcases Rat.mul_eq_zero.1 eW with h | h
  · grind
  · exact hW h

/-- **Sentido directo.** El sistema destino → origen con `h33 = 1`, es decir
`getPerspectiveTransform(rectángulo, q)`, siempre tiene solución si `q` es convexo: `h33` es
`wTL`, que no es 0. Se demuestra con el destino normalizado. -/
theorem directo_con_solucion (q : Cuad) (h : q.Convexo) :
    ∃ a b c d e f g k : Rat,
      (c = q.tl.x ∧ f = q.tl.y) ∧
      (a + c = (g + 1) * q.tr.x ∧ d + f = (g + 1) * q.tr.y) ∧
      (a + b + c = (g + k + 1) * q.br.x ∧ d + e + f = (g + k + 1) * q.br.y) ∧
      (b + c = (k + 1) * q.bl.x ∧ e + f = (k + 1) * q.bl.y) := by
  have n : q.wTL ≠ 0 := by have := h.1; grind
  obtain ⟨_, x2, y2⟩ := q.esquina_BR
  have s := q.suma_pesos
  simp only [Cuad.numX, Cuad.numY] at x2 y2
  have inv : q.wTL * (q.wTL)⁻¹ = 1 := Rat.mul_inv_cancel _ n
  generalize (q.wTL)⁻¹ = r at inv
  refine ⟨r * (q.wTR * q.tr.x) - q.tl.x, r * (q.wBL * q.bl.x) - q.tl.x, q.tl.x,
    r * (q.wTR * q.tr.y) - q.tl.y, r * (q.wBL * q.bl.y) - q.tl.y, q.tl.y,
    r * q.wTR - 1, r * q.wBL - 1, ?_, ?_, ?_, ?_⟩
  · exact ⟨rfl, rfl⟩
  · constructor <;> grind
  · constructor <;> grind
  · constructor <;> grind

end Trapecio
