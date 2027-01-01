import RecortarPdf.Trapecio
/-!
# Giro de página y recorte (`PdfCropper.tsx`)

Que cuatro giros devuelven la imagen original se demuestra en `image-rotator/formal`. Aquí está lo
propio de la web: el ángulo guardado, `visualToOriginalRect` y el recorte con la página girada.
-/
namespace Giro
open Trapecio

/-! ## Ángulo guardado -/

/-- `(cur + delta + 360) % 360`. El `%` de JavaScript es `Int.tmod`. -/
def paso (cur delta : Int) : Int := (cur + delta + 360).tmod 360

def Valido (r : Int) : Prop := r = 0 ∨ r = 90 ∨ r = 180 ∨ r = 270

instance (r : Int) : Decidable (Valido r) := by unfold Valido; infer_instance

/-- El ángulo nunca sale de `0 | 90 | 180 | 270`, el tipo `PageRotation`. -/
theorem paso_valido {r d : Int} (hr : Valido r) (hd : d = 90 ∨ d = -90) : Valido (paso r d) := by
  rcases hr with rfl | rfl | rfl | rfl <;> rcases hd with rfl | rfl <;> decide

theorem cuatro_pasos {r d : Int} (hr : Valido r) (hd : d = 90 ∨ d = -90) :
    paso (paso (paso (paso r d) d) d) d = r := by
  rcases hr with rfl | rfl | rfl | rfl <;> rcases hd with rfl | rfl <;> decide

theorem ida_y_vuelta {r : Int} (hr : Valido r) : paso (paso r 90) (-90) = r := by
  rcases hr with rfl | rfl | rfl | rfl <;> decide

/-! ## Del recorte en pantalla al de la página sin girar -/

structure Rect where
  x : Rat
  y : Rat
  w : Rat
  h : Rat

inductive Rot | r0 | r90 | r180 | r270

/-- Dónde se ve en pantalla un punto de la página girada en sentido horario. -/
def enPantalla : Rot → Punto → Punto
  | .r0, p => p
  | .r90, p => ⟨1 - p.y, p.x⟩
  | .r180, p => ⟨1 - p.x, 1 - p.y⟩
  | .r270, p => ⟨p.y, 1 - p.x⟩

/-- `visualToOriginalRect`. -/
def aOriginal (r : Rect) : Rot → Rect
  | .r0 => r
  | .r90 => ⟨r.y, 1 - r.x - r.w, r.h, r.w⟩
  | .r180 => ⟨1 - r.x - r.w, 1 - r.y - r.h, r.w, r.h⟩
  | .r270 => ⟨1 - r.y - r.h, r.x, r.h, r.w⟩

def Contiene (r : Rect) (p : Punto) : Prop :=
  r.x ≤ p.x ∧ p.x ≤ r.x + r.w ∧ r.y ≤ p.y ∧ p.y ≤ r.y + r.h

/-- `visualToOriginalRect` es correcta: conserva justo los puntos que se ven dentro del marco. -/
theorem aOriginal_correcto (r : Rect) (g : Rot) (p : Punto) :
    Contiene (aOriginal r g) p ↔ Contiene r (enPantalla g p) := by
  cases g <;> simp only [Contiene, aOriginal, enPantalla] <;> grind

/-- Un recorte dentro de la página sigue dentro de la página. -/
theorem aOriginal_dentro (r : Rect) (g : Rot)
    (h : 0 ≤ r.x ∧ 0 ≤ r.y ∧ 0 < r.w ∧ 0 < r.h ∧ r.x + r.w ≤ 1 ∧ r.y + r.h ≤ 1) :
    let o := aOriginal r g
    0 ≤ o.x ∧ 0 ≤ o.y ∧ 0 < o.w ∧ 0 < o.h ∧ o.x + o.w ≤ 1 ∧ o.y + o.h ≤ 1 := by
  cases g <;> simp only [aOriginal] <;> grind

def Rot.mas90 : Rot → Rot
  | .r0 => .r90 | .r90 => .r180 | .r180 => .r270 | .r270 => .r0

def Rot.suma (g : Rot) : Rot → Rot
  | .r0 => g | .r90 => g.mas90 | .r180 => g.mas90.mas90 | .r270 => g.mas90.mas90.mas90

/-- Por qué `totalRotation` suma: una página que ya venía girada (`origen`, su `/Rotate`) y que el
usuario vuelve a girar se ve como un único giro con la suma. -/
theorem giro_origen (origen usuario : Rot) (p : Punto) :
    enPantalla usuario (enPantalla origen p) = enPantalla (origen.suma usuario) p := by
  obtain ⟨x, y⟩ := p
  cases origen <;> cases usuario <;>
    simp only [enPantalla, Rot.suma, Rot.mas90, Punto.mk.injEq] <;> grind

/-! ## Recorte rasterizado

Si alguna página tiene trapecio, `download` rasteriza también las que solo tienen recorte. El lienzo
ya está girado y su `y` va hacia abajo, así que la región buscada es el propio marco, que es lo que
usa `rectToCanvasRegion`. Antes se usaba `recorteAnterior`; estos teoremas dicen en qué fallaba. -/

/-- Región `(sx, sy, sw, sh)` del código anterior, en fracciones del lienzo. -/
def recorteAnterior (r : Rect) (g : Rot) : Rect :=
  let o := aOriginal r g
  ⟨o.x, 1 - o.y - o.h, o.w, o.h⟩

/-- Sin girar, solo acertaba si el recorte está centrado en vertical: si no, salía reflejado. -/
theorem raster_r0 (r : Rect) : recorteAnterior r .r0 = r ↔ r.y = 1 - r.y - r.h := by
  cases r; simp only [recorteAnterior, aOriginal, Rect.mk.injEq]; grind

/-- A 90° tomaba la región traspuesta (`x` por `y`). -/
theorem raster_r90 (r : Rect) : recorteAnterior r .r90 = ⟨r.y, r.x, r.h, r.w⟩ := by
  simp only [recorteAnterior, aOriginal, Rect.mk.injEq]; grind

/-- A 180° la tomaba reflejada en horizontal. -/
theorem raster_r180 (r : Rect) : recorteAnterior r .r180 = ⟨1 - r.x - r.w, r.y, r.w, r.h⟩ := by
  simp only [recorteAnterior, aOriginal, Rect.mk.injEq]; grind

/-- Quitar el 10 % de arriba quitaba en realidad el 10 % de abajo. -/
theorem raster_falla :
    recorteAnterior ⟨0, 1/10, 1, 9/10⟩ .r0 = ⟨0, 0, 1, 9/10⟩ := by
  simp only [recorteAnterior, aOriginal, Rect.mk.injEq]; grind

/-! ## Giro y trapecio -/

/-- Las esquinas del trapecio tras un giro de 90°, renombradas según la pantalla. -/
def girar90 (q : Cuad) : Cuad :=
  let f := enPantalla .r90
  ⟨f q.bl, f q.tl, f q.tr, f q.br⟩

/-- Girar la página no cambia los pesos, solo los reparte a la esquina siguiente. -/
theorem girar90_pesos (q : Cuad) : (girar90 q).wTL = q.wBL ∧ (girar90 q).wTR = q.wTL ∧
    (girar90 q).wBR = q.wTR ∧ (girar90 q).wBL = q.wBR := by
  simp only [girar90, enPantalla, Cuad.wTL, Cuad.wTR, Cuad.wBR, Cuad.wBL, giro]; grind

/-- Un trapecio es convexo antes de girar si y solo si lo es después. -/
theorem girar90_convexo (q : Cuad) : (girar90 q).Convexo ↔ q.Convexo := by
  obtain ⟨a, b, c, d⟩ := girar90_pesos q
  simp only [Cuad.Convexo, a, b, c, d]; grind

theorem girar90_cuatro (q : Cuad) : girar90 (girar90 (girar90 (girar90 q))) = q := by
  obtain ⟨⟨_, _⟩, ⟨_, _⟩, ⟨_, _⟩, ⟨_, _⟩⟩ := q
  simp only [girar90, enPantalla, Cuad.mk.injEq, Punto.mk.injEq]; grind

end Giro
