// Pintar el gato una sola vez, sobre el modelo que gira.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CatDesign } from "./design";
import { hexToRgb } from "./design";
import type { Cells, Skin } from "./skin";
import { cellsNear, render } from "./skin";
import { PixelBtn, Swatches } from "./ui";

type Tool = "pen" | "eraser" | "piece" | "pick" | "turn";

const ZOOM = 8;
const W = 416;
const H = 352;
const POSES = [["sit", "Sentado"], ["stand", "De pie"], ["belly", "Panza arriba"]] as const;
const SIDES: [string, number, number][] = [
  ["Frente", 0, 0.15], ["Un lado", -Math.PI / 2, 0.15], ["Atrás", Math.PI, 0.15], ["Otro lado", Math.PI / 2, 0.15],
  ["Arriba", 0, 1.35], ["Abajo", 0, -1.35],
];
const STEP = Math.PI / 8;

export default function SkinEditor({ cells, design, onSkin, onExtra }: {
  cells: Cells;
  design: CatDesign;
  onSkin: (skin: Skin) => void;
  onExtra: (extra: string[]) => void;
}) {
  const [tool, setTool] = useState<Tool>("pen");
  const [slot, setSlot] = useState(2);
  const [brush, setBrush] = useState(1);
  const [mirror, setMirror] = useState(true);
  const [pose, setPose] = useState<string>("sit");
  const [angle, setAngle] = useState({ yaw: -0.5, pitch: 0.35 });
  const [tick, setTick] = useState(0);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const skin = useRef<Skin>(design.skin ?? {});
  const undoStack = useRef<Skin[]>([]);
  const drag = useRef<{ paint: boolean; x: number; y: number; before: Skin } | null>(null);

  useEffect(() => {
    skin.current = design.skin ?? {};
    setTick((t) => t + 1);
  }, [design.skin]);

  const view = useMemo(() => render(cells, pose, angle.yaw, angle.pitch, ZOOM, W, H), [cells, pose, angle]);

  useEffect(() => {
    const cx = cvRef.current?.getContext("2d");
    if (!cx) return;
    const pal = [...design.palette, ...design.extra].map(hexToRgb);
    const img = cx.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const c = view.cell[i];
      if (c < 0) continue;
      const rgb = pal[(skin.current[c] ?? cells.role(c) + 1) - 1] ?? pal[0];
      // Una línea tenue entre celdas: se ve dónde cae cada toque.
      const edge = (i % W > 0 && view.cell[i - 1] !== c) || (i >= W && view.cell[i - W] !== c);
      const l = view.light[i] * (edge ? 0.9 : 1);
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = Math.min(255, rgb[k] * l);
      img.data[i * 4 + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
  }, [view, design.palette, design.extra, cells, tick]);

  const commit = useCallback((before: Skin) => {
    if (before === skin.current) return;
    undoStack.current.push(before);
    if (undoStack.current.length > 50) undoStack.current.shift();
    onSkin(skin.current);
  }, [onSkin]);

  const put = (list: number[]) => {
    const all = mirror ? list.concat(list.map((c) => cells.mirror(c))) : list;
    const next = { ...skin.current };
    for (const c of all) {
      // Su color de siempre no es pintura.
      if (tool === "eraser" || slot === cells.role(c) + 1) delete next[c];
      else next[c] = slot;
    }
    skin.current = next;
    setTick((t) => t + 1);
  };

  const at = (e: React.PointerEvent): [number, number] => {
    const r = cvRef.current!.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * W), Math.floor(((e.clientY - r.top) / r.height) * H)];
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drag.current) return;                       // un segundo dedo no cuenta
    const [x, y] = at(e);
    const c = view.cell[y * W + x] ?? -1;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Fuera del gato, o con el botón derecho, se gira.
    const turn = tool === "turn" || c < 0 || e.button === 2;
    if (!turn && tool === "pick") {
      setSlot(skin.current[c] ?? cells.role(c) + 1);
      setTool("pen");
      return;
    }
    const before = skin.current;
    if (!turn && tool === "piece") {
      put(cells.piece(c));
      commit(before);
      return;
    }
    drag.current = { paint: !turn, x, y, before };
    if (!turn) put(cellsNear(view, x, y, ((brush - 1) * ZOOM) / 2));
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = at(e);
    if (d.paint) {
      // Sin huecos aunque el puntero vaya rápido.
      const n = Math.max(1, Math.ceil(Math.hypot(x - d.x, y - d.y) / 2));
      const hit = new Set<number>();
      for (let i = 1; i <= n; i++) {
        for (const c of cellsNear(view, Math.round(d.x + ((x - d.x) * i) / n), Math.round(d.y + ((y - d.y) * i) / n), ((brush - 1) * ZOOM) / 2)) hit.add(c);
      }
      if (hit.size) put([...hit]);
    } else {
      turnBy((x - d.x) * 0.02, (y - d.y) * 0.02);
    }
    d.x = x;
    d.y = y;
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.paint) commit(d.before);
  };
  const turnBy = (yaw: number, pitch: number) =>
    setAngle((a) => ({ yaw: a.yaw + yaw, pitch: Math.max(-1.5, Math.min(1.5, a.pitch + pitch)) }));

  const undo = () => {
    const before = undoStack.current.pop();
    if (!before) return;
    skin.current = before;
    onSkin(before);
  };
  const clear = () => {
    if (!Object.keys(skin.current).length) return;
    const before = skin.current;
    skin.current = {};
    commit(before);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-3">
        {POSES.map(([id, name]) => (
          <PixelBtn key={id} active={pose === id} onClick={() => setPose(id)}>{name}</PixelBtn>
        ))}
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 min-w-0">
          <canvas
            ref={cvRef}
            width={W}
            height={H}
            role="img"
            aria-label="El gato en 3D: pinta sobre él, arrastra el fondo para girarlo"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onContextMenu={(e) => e.preventDefault()}
            className={"block w-full border-2 border-[#2e2e2e] touch-none " + (tool === "turn" ? "cursor-grab" : "cursor-crosshair")}
            style={{ imageRendering: "pixelated" }}
          />
          <div className="flex flex-wrap gap-1 mt-2">
            <PixelBtn title="Girar a la izquierda" onClick={() => turnBy(-STEP, 0)}>◀</PixelBtn>
            <PixelBtn title="Girar a la derecha" onClick={() => turnBy(STEP, 0)}>▶</PixelBtn>
            {SIDES.map(([name, yaw, pitch]) => (
              <PixelBtn key={name} onClick={() => setAngle({ yaw, pitch })}>{name}</PixelBtn>
            ))}
          </div>
        </div>
        <div className="lg:w-56 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            <PixelBtn active={tool === "pen"} onClick={() => setTool("pen")}>Lápiz</PixelBtn>
            <PixelBtn active={tool === "piece"} title="Pinta de un toque la oreja, la pata, la cabeza…" onClick={() => setTool("piece")}>Pieza</PixelBtn>
            <PixelBtn active={tool === "eraser"} title="Vuelve al color de la zona" onClick={() => setTool("eraser")}>Borrar</PixelBtn>
            <PixelBtn active={tool === "pick"} onClick={() => setTool("pick")}>Cuentagotas</PixelBtn>
            <PixelBtn active={tool === "turn"} onClick={() => setTool("turn")}>Girar</PixelBtn>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] text-[#9c9e8f] mr-1">GROSOR</span>
            {[1, 3, 5].map((n) => (
              <PixelBtn key={n} active={brush === n} onClick={() => setBrush(n)}>{n}</PixelBtn>
            ))}
          </div>
          <PixelBtn active={mirror} title="Lo que pintes a un lado sale también en el otro" onClick={() => setMirror(!mirror)}>
            Simetría: {mirror ? "sí" : "no"}
          </PixelBtn>
          <div className="text-[10px] text-[#9c9e8f]">PINTAR CON</div>
          <Swatches design={design} slot={slot} onPick={(s) => { setSlot(s); if (tool !== "piece") setTool("pen"); }} />
          <div className="flex flex-wrap items-center gap-2">
            {slot > 6 ? (
              <input
                type="color"
                aria-label="Cambiar este color extra"
                value={design.extra[slot - 7]}
                onChange={(e) => onExtra(design.extra.map((h, i) => (i === slot - 7 ? e.target.value : h)))}
                className="w-8 h-8 border-2 border-[#2e2e2e] bg-transparent cursor-pointer p-0"
              />
            ) : null}
            {design.extra.length < 4 ? (
              <PixelBtn onClick={() => { onExtra([...design.extra, "#ffffff"]); setSlot(7 + design.extra.length); }}>+ color</PixelBtn>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1">
            <PixelBtn onClick={undo}>↩ Deshacer</PixelBtn>
            <PixelBtn onClick={clear}>Quitar pintura</PixelBtn>
          </div>
          <p className="text-[10px] text-[#9c9e8f] leading-relaxed">
            Pinta sobre el gato y arrastra el fondo para girarlo. Lo que pintes
            sale en todos los cuadros: sentado, dormido, paseando…
          </p>
        </div>
      </div>
    </div>
  );
}
