import React, { useRef } from "react";
import { clampMask, maskFromView, maskToView } from "./masks";
import type { NormalizedRect } from "./pdfOperations";
import type { PageRotation } from "./storage";

interface Props {
  masks: NormalizedRect[];
  rotation: PageRotation;
  /** Sin él, los recuadros solo se ven. */
  onChange?: (masks: NormalizedRect[]) => void;
}

/** Recuadros negros sobre una página. Ocupa todo el contenedor, que debe medir lo que la página. */
export default function MaskLayer({ masks, rotation, onChange }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const drag = useRef<null | { i: number; resize: boolean; x: number; y: number; start: NormalizedRect }>(null);

  const start = (e: React.PointerEvent, i: number, resize: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { i, resize, x: e.clientX, y: e.clientY, start: maskToView(masks[i], rotation) };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !layer.current) return;
    e.stopPropagation();
    const size = layer.current.getBoundingClientRect();
    const dx = (e.clientX - d.x) / size.width, dy = (e.clientY - d.y) / size.height;
    const s = d.start;
    const view = d.resize
      ? { ...s, w: Math.min(s.w + dx, 1 - s.x), h: Math.min(s.h + dy, 1 - s.y) }
      : { ...s, x: s.x + dx, y: s.y + dy };
    onChange?.(masks.map((m, i) => (i === d.i ? maskFromView(clampMask(view), rotation) : m)));
  };
  const end = () => { drag.current = null; };

  return (
    <div ref={layer} className="absolute inset-0 pointer-events-none">
      {masks.map((mask, i) => {
        const r = maskToView(mask, rotation);
        const style = { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` };
        if (!onChange) return <div key={i} data-mask="1" className="absolute bg-black" style={style} />;
        return (
          <div
            key={i}
            data-mask="1"
            title="Arrastra para mover"
            onPointerDown={(e) => start(e, i, false)}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            className="absolute bg-black outline outline-2 outline-white cursor-move touch-none pointer-events-auto"
            style={style}
          >
            <button
              type="button"
              aria-label={`Destapar zona ${i + 1}`}
              title="Destapar"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onChange(masks.filter((_, k) => k !== i))}
              className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-red-600 border-2 border-white text-white text-xs font-bold flex items-center justify-center shadow"
            >✕</button>
            <div
              title="Arrastra para cambiar el tamaño"
              data-mask-resize="1"
              onPointerDown={(e) => start(e, i, true)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              className="absolute -bottom-3 -right-3 w-6 h-6 rounded-sm bg-gray-900 border-2 border-white cursor-nwse-resize touch-none shadow"
            />
          </div>
        );
      })}
    </div>
  );
}
