// Construye el archivo standalone: un solo .html con el gato (o gatos)
// caminando por la pantalla. Sin three.js, sin fuentes externas, sin internet:
// funciona en compus viejas y celulares. El ⚙ de dentro lo copia entero para
// compartirlo (truco: captura su propio DOM antes de animar nada).
import catDataRaw from "./catData.js?raw";
import runtimeRaw from "./petRuntime.js?raw";
import type { CatDesign } from "./design";
import { packDesign } from "./design";

export const ATLAS_URL = "/assets/images/pixel-desk/cat.png";

async function atlasDataUrl(): Promise<string> {
  const res = await fetch(ATLAS_URL);
  if (!res.ok) throw new Error("No pude leer el atlas del gato (" + res.status + ")");
  const blob = await res.blob();
  return new Promise((ok, fail) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result));
    fr.onerror = () => fail(new Error("FileReader falló"));
    fr.readAsDataURL(blob);
  });
}

/** JSON seguro para incrustar en un <script> inline. */
function safeJson(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export async function buildPetFile(designs: CatDesign[]): Promise<string> {
  const img = await atlasDataUrl();
  const pets = designs.map(packDesign);
  const n = pets.length;
  const names = pets.map((p) => p.name).join(", ");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>pixel-desk · ${n === 1 ? pets[0].name : n + " gatos"} de pantalla</title>
<meta name="description" content="Gato${n > 1 ? "s" : ""} pixel-art (${names}) caminando por tu pantalla. Sin three.js, sin internet: funciona en cualquier compu o celular. Creado en xeland314.github.io/pixel-desk">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%;overflow:hidden}
body{background:#0b0b0b;font-family:ui-monospace,"DejaVu Sans Mono",Menlo,Consolas,monospace}
#pd-canvas{position:fixed;top:0;left:0;width:100%;height:100%;image-rendering:pixelated}
#pd-gear{position:fixed;top:14px;right:14px;width:46px;height:46px;display:flex;align-items:center;justify-content:center;background:#0b0b0b;border:3px solid #f9e6c6;cursor:pointer;z-index:20;padding:0}
#pd-gear:hover,#pd-gear:focus{background:#161616}
#pd-gear svg{width:22px;height:22px;stroke:#f9e6c6;fill:none;stroke-width:2}
#pd-panel{position:fixed;top:72px;right:14px;width:238px;max-width:calc(100vw - 28px);background:#0b0b0b;border:3px solid #f9e6c6;padding:14px;z-index:20;display:none}
#pd-panel.pd-open{display:block}
#pd-panel h2{font-size:12px;letter-spacing:3px;color:#f1a449;margin-bottom:4px}
#pd-panel .pd-sub{font-size:10px;color:#9c9e8f;margin-bottom:10px}
.pd-btn{display:block;width:100%;text-align:left;padding:9px 10px;margin:7px 0;background:#161616;color:#f9e6c6;border:2px solid #2e2e2e;font:inherit;font-size:12px;cursor:pointer}
.pd-btn:hover{border-color:#f1a449}
.pd-btn-primary{background:#f1a449;color:#0b0b0b;border-color:#c66624;font-weight:bold}
.pd-btn-primary:hover{background:#ffb85f;border-color:#c66624}
.pd-row{display:flex;align-items:center;gap:6px;margin:10px 0}
.pd-lab{font-size:11px;color:#9c9e8f;flex:1}
.pd-mini{width:34px;height:30px;background:#161616;color:#f9e6c6;border:2px solid #2e2e2e;font:inherit;font-size:13px;cursor:pointer}
.pd-mini:hover{border-color:#f1a449}
#pd-count{font-size:12px;color:#f9e6c6;width:16px;text-align:center}
.pd-credit{display:block;margin-top:10px;font-size:10px;color:#9c9e8f;text-decoration:none;line-height:1.5}
.pd-credit:hover{color:#f9e6c6}
#pd-modal{position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:30;display:none;align-items:center;justify-content:center;padding:12px}
#pd-modal.pd-open{display:flex}
.pd-box{width:min(720px,100%);max-height:88vh;display:flex;flex-direction:column;gap:10px;background:#0b0b0b;border:3px solid #f9e6c6;padding:16px}
.pd-box h2{font-size:12px;letter-spacing:3px;color:#f1a449}
.pd-hint{font-size:11px;color:#9c9e8f;line-height:1.6}
.pd-hint b{color:#f9e6c6}
#pd-src{flex:1;min-height:240px;width:100%;background:#161616;border:2px solid #2e2e2e;color:#f9e6c6;font-size:11px;line-height:1.5;padding:8px;white-space:pre;resize:vertical}
.pd-actions{display:flex;gap:8px}
.pd-actions .pd-btn{margin:0}
#pd-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(12px);background:#f1a449;color:#0b0b0b;border:3px solid #c66624;padding:10px 14px;font-size:12px;opacity:0;transition:.25s;pointer-events:none;z-index:40;max-width:calc(100vw - 40px);text-align:center}
#pd-toast.pd-show{opacity:1;transform:translateX(-50%)}
</style>
</head>
<body>
<canvas id="pd-canvas"></canvas>

<button id="pd-gear" aria-label="Configuración" title="Configuración">
<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>
</button>

<div id="pd-panel">
  <h2>PIXEL-DESK</h2>
  <div class="pd-sub">${escapeHtml(names)}</div>
  <button id="pd-copy" class="pd-btn pd-btn-primary">Copiar el archivo</button>
  <button id="pd-download" class="pd-btn">Descargar (.html)</button>
  <button id="pd-code" class="pd-btn">Ver el código</button>
  <div class="pd-row">
    <span class="pd-lab">GATOS</span>
    <button id="pd-less" class="pd-mini" aria-label="Menos gatos">&minus;</button>
    <span id="pd-count">1</span>
    <button id="pd-add" class="pd-mini" aria-label="Más gatos">+</button>
  </div>
  <button id="pd-pause" class="pd-btn">Pausar</button>
  <a class="pd-credit" href="https://xeland314.github.io/pixel-desk/" target="_blank" rel="noopener">Hecho con Pixel Desk &nearr;<br>xeland314.github.io/pixel-desk</a>
</div>

<div id="pd-modal">
  <div class="pd-box">
    <h2>EL ARCHIVO DE TU GATO</h2>
    <p class="pd-hint">P&eacute;galo en un <b>gato.html</b> con cualquier editor de texto (Bloc de notas incluido) y &aacute;brelo en el navegador: compu vieja o celular, sin internet. El bot&oacute;n <b>&#9881;</b> de dentro vuelve a copiar el archivo entero, as&iacute; puedes pas&aacute;rselo a quien quieras.</p>
    <textarea id="pd-src" readonly spellcheck="false"></textarea>
    <div class="pd-actions">
      <button id="pd-copycode" class="pd-btn pd-btn-primary">Copiar todo</button>
      <button id="pd-close" class="pd-btn">Cerrar</button>
    </div>
  </div>
</div>

<div id="pd-toast"></div>

<script>
${catDataRaw}
</script>
<script>
${runtimeRaw}
</script>
<script>
window.PixelDeskImg = "${img}";
window.PixelDeskDesigns = ${safeJson(pets)};
</script>
<script>
window.__PET_SRC = '<!DOCTYPE html>\\n' + document.documentElement.outerHTML;
window.PixelDeskPet.init({ mode: 'screen', img: window.PixelDeskImg, data: window.PixelDeskData, designs: window.PixelDeskDesigns, maxCats: 8 });
</script>
</body>
</html>
`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Copiar al portapapeles con respaldo para navegadores viejos. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* sigue con el camino viejo */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Descarga un archivo de texto. */
export function downloadText(src: string, filename = "pixel-desk-gato.html", type = "text/html"): void {
  const a = document.createElement("a");
  const blob = new Blob([src], { type: type + ";charset=utf-8" });
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
