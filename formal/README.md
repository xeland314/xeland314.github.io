# Demostraciones de `/recortar-pdf`

Proyecto de [Lean 4](https://lean-lang.org) sin dependencias sobre la corrección trapezoidal y el
recorte con páginas giradas (`src/components/tools/pdf-crop/`).

```bash
cd formal
lake build                                # comprueba todas las demostraciones
lake env lean RecortarPdf/Audit.lean      # axiomas usados; no debe aparecer sorryAx
```

| Archivo | Qué demuestra | Código |
| --- | --- | --- |
| `Trapecio` | El denominador de la homografía no se anula en ningún punto de la salida si y solo si el cuadrilátero es estrictamente convexo (`denom_no_cero_iff`). Si lo es, nunca se lee fuera de la página (`dentro_x`, `dentro_y`) | `warp.ts`, `detectQuad.ts` |
| `Inversa` | La homografía es única salvo un factor (`unica`) y su determinante es el producto de los cuatro pesos. Calcularla de destino a origen siempre tiene solución si es convexo (`directo_con_solucion`) | `warp.ts` |
| `Giro` | El ángulo guardado sigue en 0/90/180/270; `visualToOriginalRect` conserva justo lo que se ve en el marco; el giro propio del PDF y el del usuario se suman; girar no cambia la convexidad | `PdfCropper.tsx`, `pdfOperations.ts` |

Que cuatro giros de 90° devuelven la imagen original, con sus dimensiones, se demuestra en
[`image_rotator/formal`](https://github.com/xeland314/image_rotator/tree/main/formal).

## Fallos que salieron de aquí (corregidos)

- `radial_sin_solucion`: se calculaba origen → destino con `h33 = 1` y luego se invertía. Si los
  lados izquierdo y derecho, prolongados, se cortan en la esquina superior izquierda de la página,
  ese sistema no tiene solución y la página salía negra. Ahora se calcula destino → origen.
- `cruzado_falla`, `concavo_falla`: se podían arrastrar las esquinas hasta un trapecio cruzado o
  cóncavo. `moveQuadCorner` ya no lo permite.
- `raster_r0`, `raster_r90`, `raster_r180`, `raster_falla`: si otra página tenía trapecio, el recorte
  rectangular salía de la región equivocada (reflejada o traspuesta).
- `giro_origen`: el giro del usuario reemplazaba al que ya traía el PDF en vez de sumarse.
- `area_falla`: el área de `detectTrapezoidQuad` solo era exacta en casos como el simétrico.

## Qué no demuestra

- Que el TypeScript sea idéntico a estas definiciones. `warp.test.ts` compara la fórmula con
  `getPerspectiveTransform` en trapecios convexos al azar, y `e2e/` prueba la herramienta en Chrome.
- Nada sobre redondeo: aquí los números son racionales exactos y el código usa coma flotante.
- La interpolación de colores ni la detección de bordes.
