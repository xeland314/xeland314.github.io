import { getSubsets } from "../layout";
import { renderLayoutHTML, renderMatrixHTML, tileLabel } from "../svg";
import type { PartialExportConfig } from "../types";
import { state, readLayout } from "./StateManager";
import { toBlob } from "html-to-image";
import JSZip from "jszip";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function renderExportSelection() {
  const container = document.getElementById("export-selection");
  if (!container) return;
  if (state.sequence.length === 0) {
    container.classList.add("hidden");
    return;
  }
  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="border border-gray-200 dark:border-gray-800 rounded-2xl p-3 max-h-48 overflow-y-auto">
      <p class="text-xs text-gray-600 dark:text-gray-400 mb-2">Selecciona fichas para exportar</p>
      <div class="flex flex-wrap gap-1.5">
        ${state.sequence.map((tile, i) => {
          const label = tileLabel(tile);
          return `
            <label class="flex items-center gap-1 border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1 cursor-pointer hover:border-rose-500 transition-colors">
              <input type="checkbox" data-export-idx="${i}" class="export-checkbox w-3.5 h-3.5 accent-rose-600" />
              <span class="text-xs font-mono">${i + 1}. ${label}</span>
            </label>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

export function initExportController() {
  const exportModeSelect = document.getElementById("export-mode") as HTMLSelectElement;
  const exportSegmentWrap = document.getElementById("export-segment-wrap");
  const exportSelectionDiv = document.getElementById("export-selection");

  exportModeSelect?.addEventListener("change", () => {
    const mode = exportModeSelect.value;
    if (exportSegmentWrap) exportSegmentWrap.classList.toggle("hidden", mode !== "segmentado");
    if (mode === "seleccion") {
      renderExportSelection();
    } else {
      exportSelectionDiv?.classList.add("hidden");
    }
  });

  document.getElementById("btn-export")?.addEventListener("click", async () => {
    const btn = document.getElementById("btn-export") as HTMLButtonElement;
    if (!btn || (!state.matrix && state.sequence.length === 0)) return;

    const mode = exportModeSelect.value;
    const ghost = document.getElementById("export-ghost");
    if (!ghost) return;

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = "Exportando...";

    try {
      let exportConfig: PartialExportConfig;
      if (mode === "seleccion" && !state.matrix) {
        const checkboxes = document.querySelectorAll<HTMLInputElement>(".export-checkbox:checked");
        const indices = Array.from(checkboxes).map((cb) => parseInt(cb.dataset.exportIdx!)).filter((n) => !isNaN(n));
        if (indices.length === 0) { btn.textContent = originalText; btn.disabled = false; return; }
        exportConfig = { mode: "seleccion", indices };
      } else if (mode === "segmentado") {
        const segSize = parseInt((document.getElementById("export-segment-size") as HTMLInputElement)?.value) || 4;
        exportConfig = { mode: "segmentado", segmentSize: segSize };
      } else {
        exportConfig = { mode: "completa" };
      }

      const currentLayout = readLayout();
      // Una matriz se exporta siempre entera: trocearla rompería la regla por filas y columnas.
      const paginas = state.matrix
        ? [renderMatrixHTML(state.matrix)]
        : getSubsets(state.sequence, exportConfig).map((subset) => renderLayoutHTML(subset, currentLayout));
      const blobs: Blob[] = [];

      for (const html of paginas) {
        ghost.innerHTML = html;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const rect = ghost.getBoundingClientRect();
        try {
          const blob = await toBlob(ghost, {
            pixelRatio: 2,
            width: Math.ceil(rect.width),
            height: Math.ceil(rect.height),
            cacheBust: true,
          });
          if (blob) blobs.push(blob);
          else console.warn("toBlob devolvió null para una de las imágenes");
        } catch (err) {
          console.error("Falló la captura de un subset:", err);
        }
        ghost.innerHTML = "";
      }

      if (blobs.length === 0) return;

      if (blobs.length === 1) {
        downloadBlob(blobs[0], "dominos-layout.png");
      } else {
        const zip = new JSZip();
        blobs.forEach((blob, i) => {
          zip.file(`pregunta-${i + 1}.png`, blob);
        });
        const zipBlob = await zip.generateAsync({ type: "blob" });
        downloadBlob(zipBlob, "set-dominos.zip");
      }
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}
