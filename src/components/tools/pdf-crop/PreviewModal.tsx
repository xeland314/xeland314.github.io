import { PDFJS_WASM_URL } from "../../../utils/pdfjsWasm";
import React, { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.mjs?url";
import type { NormalizedRect } from "./pdfOperations";
import { isFullRect, totalRotation } from "./pdfOperations";

if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
}

import MaskLayer from "./MaskLayer";
import { maskFromView } from "./masks";
import type { PageRotation, Quad } from "./storage";
interface Props {
  pdfBytes: Uint8Array;
  pageIndex: number;
  pageCount?: number;
  thumbnailSrc: string | null;
  rect: NormalizedRect;
  quad?: Quad | null;
  rotation?: PageRotation;
  masks?: NormalizedRect[];
  onMasksChange: (idx: number, masks: NormalizedRect[]) => void;
  watermarkUrl?: string | null;
  watermarkOpacity?: number;
  watermarkScale?: number;
  watermarkPosition?: string;
  onRectChange: (idx: number, newRect: NormalizedRect, startRect: NormalizedRect) => void;
  onQuadPoint?: (idx: number, pIdx: number, pt: { x: number; y: number }) => void;
  onDelete?: (idx: number) => void;
  onNavigate?: (newIdx: number) => void;
  onClose: () => void;
}

export default function PreviewModal({ pdfBytes, pageIndex, pageCount, thumbnailSrc, rect, quad = null, rotation = 0, masks = [], onMasksChange, watermarkUrl=null, watermarkOpacity=0.18, watermarkScale=0.35, watermarkPosition="center", onRectChange, onQuadPoint, onDelete, onNavigate, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [highResReady, setHighResReady] = useState(false);
  const [renderError, setRenderError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dragRef = useRef<null | { type: "move" | "resize"; handle?: string; startX: number; startY: number; startRect: NormalizedRect }>(null);
  const quadDragRef = useRef<null | { pIdx: number; startX: number; startY: number; startQuad: Quad }>(null);
  const total = pageCount ?? pageIndex + 1;
  const hasPrev = pageIndex > 0;
  const hasNext = pageCount !== undefined ? pageIndex < pageCount - 1 : false;
  // reset confirm al cambiar página
  useEffect(() => { setConfirmDelete(false); }, [pageIndex]);

  // high-res render solo de esta página, desde bytes originales
  useEffect(() => {
    setHighResReady(false);
    setRenderError(false);
    const ac = new AbortController();
    let doc: any = null;
    let pageProxy: any = null;
    let cancelled = false;
    (async () => {
      try {
        const task = pdfjsLib.getDocument({ data: pdfBytes.slice(0), wasmUrl: PDFJS_WASM_URL });
        doc = await task.promise;
        if (ac.signal.aborted || cancelled) return;
        pageProxy = await doc.getPage(pageIndex + 1);
        if (ac.signal.aborted || cancelled) return;
        // gira el lienzo, no el CSS: así el marco cubre justo lo que se ve
        const rot = totalRotation(pageProxy.rotate, rotation);
        const viewport = pageProxy.getViewport({ scale: 1, rotation: rot });
        // adapta al monitor: ~90vw / 85vh, máx 1200px ancho para precisión sin OOM
        const maxW = Math.min(window.innerWidth * 0.88, 1200);
        const maxH = window.innerHeight * 0.82;
        const scaleW = maxW / viewport.width;
        const scaleH = maxH / viewport.height;
        const scale = Math.min(scaleW, scaleH, 3); // cap 3x para no explotar
        const vp = pageProxy.getViewport({ scale, rotation: rot });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.ceil(vp.width);
        canvas.height = Math.ceil(vp.height);
        const ctx = canvas.getContext("2d", { alpha: false });
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await pageProxy.render({ canvasContext: ctx as any, viewport: vp, canvas } as any).promise;
        }
        if (wrapRef.current) {
          wrapRef.current.style.aspectRatio = `${vp.width} / ${vp.height}`;
        }
        if (!ac.signal.aborted && !cancelled) setHighResReady(true);
      } catch (e:any) {
        if (e?.name === "AbortError" || ac.signal.aborted) return;
        console.error("preview high-res", e);
        setRenderError(true);
      } finally {
        if (pageProxy) try { pageProxy.cleanup(); } catch {}
      }
    })();
    return () => {
      cancelled = true;
      ac.abort();
      if (pageProxy) try { pageProxy.cleanup(); } catch {}
      if (doc) try { doc.loadingTask.destroy(); } catch {}
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
    };
  }, [pdfBytes, pageIndex, rotation]);

  // Esc para cerrar, flechas para navegar
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (confirmDelete) setConfirmDelete(false); else onClose(); }
      if (e.key === "ArrowLeft" && hasPrev && onNavigate) { e.preventDefault(); onNavigate(pageIndex - 1); }
      if (e.key === "ArrowRight" && hasNext && onNavigate) { e.preventDefault(); onNavigate(pageIndex + 1); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, hasPrev, hasNext, onNavigate, pageIndex, confirmDelete]);

  const handlePointerDown = (e: React.PointerEvent, type: "move" | "resize", handle?: string) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { type, handle, startX: e.clientX, startY: e.clientY, startRect: { ...rect } };
    (e.target as Element).setPointerCapture?.(e.nativeEvent.pointerId);
  };
  const handleQuadPointerDown = (e: React.PointerEvent, pIdx: number) => {
    e.preventDefault(); e.stopPropagation();
    if (!quad || !onQuadPoint) return;
    quadDragRef.current = { pIdx, startX: e.clientX, startY: e.clientY, startQuad: quad.map(p=>({ ...p })) as Quad };
    (e.target as Element).setPointerCapture?.(e.nativeEvent.pointerId);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || !wrapRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      const dx = (e.clientX - d.startX) / r.width;
      const dy = (e.clientY - d.startY) / r.height;
      let nr: NormalizedRect = { ...d.startRect };
      if (d.type === "move") {
        nr.x = d.startRect.x + dx;
        nr.y = d.startRect.y + dy;
      } else {
        const h = d.handle;
        if (h === "se") { nr.w = d.startRect.w + dx; nr.h = d.startRect.h + dy; }
        else if (h === "nw") { nr.x = d.startRect.x + dx; nr.y = d.startRect.y + dy; nr.w = d.startRect.w - dx; nr.h = d.startRect.h - dy; }
        else if (h === "ne") { nr.y = d.startRect.y + dy; nr.w = d.startRect.w + dx; nr.h = d.startRect.h - dy; }
        else if (h === "sw") { nr.x = d.startRect.x + dx; nr.w = d.startRect.w - dx; nr.h = d.startRect.h + dy; }
        else if (h === "n") { nr.y = d.startRect.y + dy; nr.h = d.startRect.h - dy; }
        else if (h === "s") { nr.h = d.startRect.h + dy; }
        else if (h === "e") { nr.w = d.startRect.w + dx; }
        else if (h === "w") { nr.x = d.startRect.x + dx; nr.w = d.startRect.w - dx; }
      }
      onRectChange(pageIndex, nr, d.startRect);
    };
    const onUp = () => { dragRef.current = null; };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [pageIndex, onRectChange]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = quadDragRef.current;
      if (!d || !wrapRef.current || !onQuadPoint) return;
      const r = wrapRef.current.getBoundingClientRect();
      const dx = (e.clientX - d.startX) / r.width;
      const dy = (e.clientY - d.startY) / r.height;
      const st = d.startQuad[d.pIdx];
      onQuadPoint(pageIndex, d.pIdx, { x: st.x + dx, y: st.y + dy });
    };
    const onUp = () => { quadDragRef.current = null; };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  }, [pageIndex, onQuadPoint]);

  const borderColor = isFullRect(rect) ? "rgba(245,158,11,0.95)" : "#f59e0b";
  const bg = isFullRect(rect) ? "rgba(245,158,11,0.06)" : "rgba(245,158,11,0.14)";

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[min(1200px,88vw)] max-h-[92vh] flex flex-col bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold bg-gray-900 text-white px-2.5 py-1 rounded-full">Pág. {pageIndex + 1}{pageCount ? ` / ${pageCount}` : ""}{rotation ? ` · ${rotation}°` : ""}{quad ? " · ◫" : ""}</span>
            <span className="text-xs text-gray-500 hidden sm:inline">{quad ? "Arrastra esquinas del trapecio — warp a rectángulo" : "Arrastra el marco naranja — precisión a nivel de píxel"} · <b>Esc</b> · <b>← →</b> navegar</span>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300">✕</button>
        </div>

        <div className="relative flex-1 overflow-auto bg-gray-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
          {/* botones laterales anterior/siguiente */}
          {onNavigate && (
            <>
              <button
                onClick={() => hasPrev && onNavigate(pageIndex - 1)}
                disabled={!hasPrev}
                aria-label="Página anterior"
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 shadow-xl flex items-center justify-center text-lg sm:text-xl disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 transition-transform"
              >‹</button>
              <button
                onClick={() => hasNext && onNavigate(pageIndex + 1)}
                disabled={!hasNext}
                aria-label="Página siguiente"
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 shadow-xl flex items-center justify-center text-lg sm:text-xl disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95 transition-transform"
              >›</button>
            </>
          )}
          <div ref={wrapRef} className="relative inline-block max-w-full max-h-full">
            <div>
              {/* placeholder blur mientras carga high-res (la miniatura va sin girar) */}
              {!highResReady && thumbnailSrc && !rotation && (
                <img src={thumbnailSrc} alt="" className="absolute inset-0 w-full h-full object-contain rounded-lg blur-[6px] opacity-60 pointer-events-none" />
              )}
              <canvas ref={canvasRef} className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-lg bg-white" style={{ display: highResReady ? "block" : "none" }} />
              {!highResReady && (!thumbnailSrc || !!rotation) && (
                <div className="w-[480px] h-[640px] max-w-[60vw] bg-gray-100 dark:bg-gray-800 animate-pulse rounded-lg flex items-center justify-center text-xs text-gray-400">Generando alta resolución…</div>
              )}
              {renderError && <div className="absolute inset-0 flex items-center justify-center text-xs text-red-500 bg-white/80 rounded-lg">Error al renderizar página</div>}
            </div>

            {/* marca de agua preview */}
            {watermarkUrl && (
              watermarkPosition==="tile" ? (
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage:`url(${watermarkUrl})`, backgroundRepeat:"repeat", backgroundSize:`${watermarkScale*40}% auto`, opacity: watermarkOpacity }} />
              ) : (
                <img src={watermarkUrl} alt="" className="absolute pointer-events-none select-none" style={{
                  opacity: watermarkOpacity,
                  width: `${watermarkScale*100}%`,
                  height: "auto",
                  left: watermarkPosition==="center" ? "50%" : watermarkPosition.includes("left") ? "6%" : "auto",
                  right: watermarkPosition.includes("right") ? "6%" : "auto",
                  top: watermarkPosition==="center" ? "50%" : watermarkPosition.includes("top") ? "6%" : "auto",
                  bottom: watermarkPosition.includes("bottom") ? "6%" : "auto",
                  transform: watermarkPosition==="center" ? "translate(-50%,-50%)" : "none",
                }} draggable={false} />
              )
            )}
            {/* overlay — quad trapecio si existe, si no rect naranja */}
            {quad ? (
              <>
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polygon points={quad.map(p=>`${p.x*100},${p.y*100}`).join(" ")} fill="rgba(99,102,241,0.14)" stroke="rgba(99,102,241,0.95)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
                </svg>
                {quad.map((pt,i)=>(
                  <div key={i} onPointerDown={e=>handleQuadPointerDown(e,i)} title={`Esquina ${i+1}`} className="absolute w-7 h-7 sm:w-6 sm:h-6 bg-indigo-500 border-2 border-white rounded-full shadow -translate-x-1/2 -translate-y-1/2 cursor-move hover:scale-110 active:scale-125 transition-transform touch-manipulation" style={{ left: `${pt.x*100}%`, top: `${pt.y*100}%` }} />
                ))}
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-indigo-500 text-white text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full shadow pointer-events-none">Trapecio → rectángulo</span>
              </>
            ) : (
              <div
                data-crop-box="1"
                onPointerDown={(e) => {
                  const t = e.target as HTMLElement;
                  if (t.dataset.handle) return;
                  handlePointerDown(e, "move");
                }}
                className="absolute inset-0 rounded-sm cursor-move touch-none"
                style={{
                  left: `${rect.x * 100}%`,
                  top: `${rect.y * 100}%`,
                  width: `${rect.w * 100}%`,
                  height: `${rect.h * 100}%`,
                  border: `2.5px dashed ${borderColor}`,
                  background: bg,
                  boxShadow: "0 0 0 9999px rgba(0,0,0,0.38)",
                }}
              >
                {(["nw","ne","sw","se","n","s","e","w"] as const).map((pos) => {
                  const isCorner = ["nw","ne","sw","se"].includes(pos);
                  const style: React.CSSProperties = isCorner ? { width: 22, height: 22 } : pos === "n" || pos === "s" ? { width: 40, height: 16, borderRadius: 9999 } : { width: 16, height: 40, borderRadius: 9999 };
                  const posStyle: Record<string, React.CSSProperties> = {
                    nw: { left: -11, top: -11, cursor: "nw-resize" },
                    ne: { right: -11, top: -11, cursor: "ne-resize" },
                    sw: { left: -11, bottom: -11, cursor: "sw-resize" },
                    se: { right: -11, bottom: -11, cursor: "se-resize" },
                    n: { left: "50%", top: -8, transform: "translateX(-50%)", cursor: "n-resize" },
                    s: { left: "50%", bottom: -8, transform: "translateX(-50%)", cursor: "s-resize" },
                    w: { left: -8, top: "50%", transform: "translateY(-50%)", cursor: "w-resize" },
                    e: { right: -8, top: "50%", transform: "translateY(-50%)", cursor: "e-resize" },
                  };
                  return <div key={pos} data-handle={pos} onPointerDown={(e) => handlePointerDown(e, "resize", pos)} className="absolute bg-amber-500 border-2 border-white rounded-sm shadow-md touch-manipulation" style={{ ...style, ...(posStyle[pos] as any), position: "absolute" } as React.CSSProperties} />;
                })}
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full shadow pointer-events-none">Conservar</span>
              </div>
            )}
            {highResReady && <MaskLayer masks={masks} rotation={rotation} onChange={(m) => onMasksChange(pageIndex, m)} />}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onMasksChange(pageIndex, [...masks, maskFromView({ x: 0.42, y: 0.42, w: 0.16, h: 0.16 }, rotation)])}
              className="px-3.5 py-1.5 rounded-full border border-gray-300 dark:border-gray-600 text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
            >⬛ Tapar zona</button>
            <span className="text-[11px] text-gray-500 hidden sm:inline">Solo esta imagen en alta resolución · original intacto para Descargar</span>
            {onDelete && (
              confirmDelete ? (
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-red-600 dark:text-red-300">¿Eliminar pág. {pageIndex+1}?</span>
                  <button onClick={() => { setConfirmDelete(false); onDelete(pageIndex); }} className="px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold">Sí</button>
                  <button onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 border text-gray-700 dark:text-gray-200">No</button>
                </span>
              ) : (
                <button onClick={() => setConfirmDelete(true)} className="px-3.5 py-1.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold flex items-center gap-1.5 dark:border-red-900 dark:bg-red-950/40 dark:hover:bg-red-950/70 dark:text-red-300">🗑 Eliminar</button>
              )
            )}
          </div>
          <div className="flex items-center gap-2">
            {onNavigate && pageCount && pageCount>1 && (
              <span className="text-[11px] font-mono text-gray-400 mr-1">{pageIndex+1} / {pageCount}</span>
            )}
            <button onClick={onClose} className="px-5 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-bold">Listo</button>
          </div>
        </div>
      </div>
    </div>
  );
}
