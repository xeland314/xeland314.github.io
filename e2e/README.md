# Pruebas en Chrome de las herramientas PDF

Abren `/recortar-pdf`, `/comprimir-pdf` y `/marca-agua-pdf` en el Google Chrome instalado, descargan
el resultado y lo comparan con el original. Tardan unos 30 segundos.

```bash
npm run build && npm run test:e2e                     # prueba dist/
E2E_URL=https://xeland314.github.io npm run test:e2e  # prueba el sitio publicado
```

`escaneo-girado.pdf` es un escaneo sintético (CCITT, girado y con CropBox); lo crea
`generar-escaneo.py`. `npm test` no incluye estas pruebas.

El recorte inteligente se prueba con cuestionarios inventados (`cuestionario.fixture.ts`): no hay
fotos ni datos de estudiantes en el repositorio. «Tapar caras» se prueba con `retrato.jpg`, la Mona Lisa
(dominio público).
