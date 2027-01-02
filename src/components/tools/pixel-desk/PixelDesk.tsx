// Pixel Desk · creador de gatos pixel-art para la pantalla.
//
// Cuatro caminos para diseñar tu gato: presets, pintarlo sobre el modelo 3D
// (una vez para todos los cuadros), retocar un cuadro suelto de los sprites
// horneados de pixel-desk o describiéndolo con palabras.
// Al final, un botón arma un único archivo .html que camina por cualquier
// pantalla — sin three.js, pensado para compus viejas y celulares.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CatDesign, Preset, Px } from "./design";
import {
  PRESETS,
  cloneDesign,
  designFrom,
  deriveStripes,
  loadDesigns,
  packDesign,
  parseDesigns,
  normalizeHex,
  saveDesigns,
} from "./design";
import type { ParsedCat } from "./prompt";
import { parsePrompt, randomCat, toDesign } from "./prompt";
import { ATLAS_URL, buildPetFile, copyText, downloadText } from "./generate";
import { ROLE_NAMES, PixelBtn, Swatches } from "./ui";
import type { CatModel } from "./skin";
import { Cells, SKIN_URL, readSkinMap, spreadSkin } from "./skin";
import SkinEditor from "./SkinEditor";
import catModel from "./cat-model.json";
import "./catData.js";
import "./petRuntime.js";

// ── tipos del runtime (globals de los .js vanilla) ─────────────────────────
interface Grid {
  role: Uint8Array;
  fac: Float64Array;
}
interface Atlas {
  grids: Grid[];
  /** Por cuadro, qué celda del modelo se ve en cada píxel. */
  skin: Int32Array[];
  frames: { x: number; y: number; w: number; h: number; ox: number; oy: number }[];
  utils: {
    parseData: (d: unknown) => unknown;
    decode: (img: HTMLImageElement, p: unknown) => Grid[];
    shade: (base: number[], r: number, g: number, b: number) => number[];
    resolvePalette: (d: CatDesign) => number[][];
    hex2rgb: (h: string) => number[];
  };
}

const W = () => globalThis as unknown as { PixelDeskData: unknown; PixelDeskPet: { init: (o: object) => PetApi; utils: Atlas["utils"] } };
type PetApi = {
  setDesigns: (list: CatDesign[]) => void;
  destroy: () => void;
};

const CELLS = new Cells(catModel as CatModel);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("No pude cargar " + src));
    img.src = src;
  });
}

function pixelsOf(img: HTMLImageElement): ImageData {
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const cx = cv.getContext("2d")!;
  cx.drawImage(img, 0, 0);
  return cx.getImageData(0, 0, cv.width, cv.height);
}

const FRAME_GROUPS: { name: string; frames: number[] }[] = [
  { name: "Sentado", frames: range(0, 13) },
  { name: "Se acuesta", frames: range(14, 59) },
  { name: "Dormido", frames: [60, 61, 114, 115, 116, 117] },
  { name: "Se estira y pasea", frames: range(62, 113) },
  { name: "Panza arriba", frames: range(118, 151) },
];

/** Cuadros de muestra: sentado, de perfil, dormido, estirándose, paseando y panza arriba. */
const SAMPLES = [0, 20, 60, 75, 91, 130];

function range(a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

/** Pinta un frame (rejilla + retoques + paleta) en un canvas a 1:1. */
function paintFrame(
  cv: HTMLCanvasElement,
  at: Atlas,
  design: CatDesign,
  fi: number
): void {
  const f = at.frames[fi];
  const g = at.grids[fi];
  if (!f || !g) return;
  cv.width = f.w;
  cv.height = f.h;
  const cx = cv.getContext("2d");
  if (!cx) return;
  const pal = at.utils.resolvePalette(design);
  const ovList = design.ov[fi];
  const ov = new Map<number, Px>();
  if (ovList) for (const p of ovList) ov.set(p[1] * f.w + p[0], p);
  const id = cx.createImageData(f.w, f.h);
  const dd = id.data;
  for (let i = 0; i < f.w * f.h; i++) {
    const r = g.role[i];
    const o = i * 4;
    const px = ov.get(i);
    if (px) {
      if (px[2] === 0) continue; // borrado: transparente
      let c = pal[px[2] - 1] || pal[0]; // valor = índice de paleta + 1
      if (px[3] && r !== 255) c = at.utils.shade(c, g.fac[i * 3], g.fac[i * 3 + 1], g.fac[i * 3 + 2]);
      dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255;
      continue;
    }
    if (r === 255) continue;
    const base = pal[r];
    const c = at.utils.shade(base, g.fac[i * 3], g.fac[i * 3 + 1], g.fac[i * 3 + 2]);
    dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255;
  }
  cx.putImageData(id, 0, 0);
}

// ── componentes chicos ─────────────────────────────────────────────────────
function FrameThumb({ at, design, fi, px = 2 }: { at: Atlas; design: CatDesign; fi: number; px?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const f = at.frames[fi];
  useEffect(() => {
    if (ref.current && at) paintFrame(ref.current, at, design, fi);
  }, [at, design, fi]);
  if (!f) return null;
  return (
    <canvas
      ref={ref}
      style={{ width: f.w * px, height: f.h * px, imageRendering: "pixelated" }}
      aria-hidden
    />
  );
}

// ── editor de píxeles ──────────────────────────────────────────────────────
type Tool = "pen" | "eraser" | "fill" | "pick";

function PixelEditor({
  at,
  design,
  full,
  onOv,
}: {
  at: Atlas;
  design: CatDesign;
  /** El mismo gato, con la pintura del modelo en cada cuadro. */
  full: CatDesign;
  onOv: (fi: number, entries: [number, number, number][]) => void;
}) {
  const [groupIx, setGroupIx] = useState(0);
  const [fi, setFi] = useState(0);
  const [tool, setTool] = useState<Tool>("pen");
  const [slot, setSlot] = useState(1); // 1-6 roles, 7+ extras
  const [tick, setTick] = useState(0); // repintado en vivo
  const cvRef = useRef<HTMLCanvasElement>(null);
  const ovMap = useRef(new Map<number, number>());
  const undoStack = useRef<[number, number, number][][]>([]);
  const drawing = useRef(false);
  const CELL = 12;
  const f = at.frames[fi];

  // carga los retoques del frame al elegirlo
  useEffect(() => {
    ovMap.current = new Map();
    for (const p of design.ov[fi] || []) ovMap.current.set(p[1] * f.w + p[0], p[2]);
    undoStack.current = [];
  }, [fi, design.id, f.w]);

  const fromSkin = useMemo(
    () => new Map((full.ov[fi] ?? []).filter((p) => p[3]).map((p) => [p[1] * f.w + p[0], p[2]])),
    [full, fi, f.w]
  );

  const composed = useCallback(
    (i: number): number => {
      const v = ovMap.current.get(i);
      if (v !== undefined) return v;
      const r = at.grids[fi].role[i];
      return r === 255 ? 0 : fromSkin.get(i) ?? r + 1;
    },
    [at, fi, fromSkin]
  );

  // repinta el editor (rejilla + celdas)
  useEffect(() => {
    const cv = cvRef.current;
    if (!cv || !f) return;
    const pal = at.utils.resolvePalette(design);
    cv.width = f.w * CELL;
    cv.height = f.h * CELL;
    const cx = cv.getContext("2d");
    if (!cx) return;
    cx.imageSmoothingEnabled = false;
    // fondo ajedrez
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) {
        cx.fillStyle = (x + y) % 2 ? "#101010" : "#0b0b0b";
        cx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) {
        const i = y * f.w + x;
        const v = composed(i);
        if (v === 0) continue;
        const base = pal[v - 1] || pal[0];
        let col = `rgb(${base[0]},${base[1]},${base[2]})`;
        if (!ovMap.current.has(i)) {
          const g = at.grids[fi];
          const c = at.utils.shade(
            base,
            g.fac[i * 3],
            g.fac[i * 3 + 1],
            g.fac[i * 3 + 2]
          );
          col = `rgb(${c[0]},${c[1]},${c[2]})`;
        }
        cx.fillStyle = col;
        cx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
    // rejilla
    cx.strokeStyle = "rgba(46,46,46,0.55)";
    cx.lineWidth = 1;
    for (let x = 0; x <= f.w; x++) {
      cx.beginPath();
      cx.moveTo(x * CELL + 0.5, 0);
      cx.lineTo(x * CELL + 0.5, f.h * CELL);
      cx.stroke();
    }
    for (let y = 0; y <= f.h; y++) {
      cx.beginPath();
      cx.moveTo(0, y * CELL + 0.5);
      cx.lineTo(f.w * CELL, y * CELL + 0.5);
      cx.stroke();
    }
  }, [fi, design, at, CELL, composed, tick, f]);

  const commit = useCallback(() => {
    const entries: [number, number, number][] = [];
    for (const [i, v] of ovMap.current) {
      entries.push([i % f.w, Math.floor(i / f.w), v]);
    }
    entries.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    onOv(fi, entries);
  }, [fi, f.w, onOv]);

  const applyAt = useCallback(
    (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= f.w || y >= f.h) return;
      const i = y * f.w + x;
      if (tool === "pick") {
        const v = composed(i);
        if (v === 0) setTool("eraser");
        else {
          setSlot(v);
          setTool("pen");
        }
        return;
      }
      if (tool === "fill") {
        const target = composed(i);
        const val = slot;
        if (val === target) return;
        const seen = new Set<number>();
        const stack = [i];
        while (stack.length) {
          const j = stack.pop() as number;
          if (seen.has(j)) continue;
          if (composed(j) !== target) continue;
          seen.add(j);
          ovMap.current.set(j, val);
          const jx = j % f.w;
          if (jx > 0) stack.push(j - 1);
          if (jx < f.w - 1) stack.push(j + 1);
          if (j >= f.w) stack.push(j - f.w);
          if (j < f.w * (f.h - 1)) stack.push(j + f.w);
        }
        setTick((t) => t + 1);
        commit();
        return;
      }
      const val = tool === "eraser" ? 0 : slot;
      if (ovMap.current.get(i) !== val) {
        ovMap.current.set(i, val);
        setTick((t) => t + 1);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool, slot, f.w, f.h, composed, commit]
  );

  const cellFromEvent = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
      const cv = cvRef.current;
      if (!cv) return [-1, -1];
      const r = cv.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * f.w);
      const y = Math.floor(((e.clientY - r.top) / r.height) * f.h);
      return [x, y];
    },
    [f.w, f.h]
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = cellFromEvent(e);
    if (tool !== "pick") {
      undoStack.current.push([...ovMap.current].map(([i, v]) => [i % f.w, (i / f.w) | 0, v] as [number, number, number]));
      if (undoStack.current.length > 30) undoStack.current.shift();
    }
    drawing.current = tool === "pen" || tool === "eraser";
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    applyAt(x, y);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const [x, y] = cellFromEvent(e);
    applyAt(x, y);
  };
  const onUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    commit();
  };

  const undo = () => {
    const prev = undoStack.current.pop();
    if (!prev) return;
    ovMap.current = new Map(prev.map(([x, y, v]) => [y * f.w + x, v]));
    setTick((t) => t + 1);
    commit();
  };
  const resetFrame = () => {
    undoStack.current.push([]);
    ovMap.current = new Map();
    setTick((t) => t + 1);
    commit();
  };

  const group = FRAME_GROUPS[groupIx];
  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-3">
        {FRAME_GROUPS.map((gr, ix) => (
          <PixelBtn key={gr.name} active={ix === groupIx} onClick={() => setGroupIx(ix)}>
            {gr.name}
          </PixelBtn>
        ))}
      </div>
      <div className="flex flex-wrap gap-1 mb-4 max-h-36 overflow-y-auto border-2 border-[#2e2e2e] p-2 bg-[#0b0b0b]">
        {group.frames.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setFi(n)}
            title={`Cuadro ${n}`}
            className={
              "p-1 border-2 cursor-pointer " +
              (n === fi ? "border-[#f1a449]" : "border-[#161616] hover:border-[#2e2e2e]")
            }
          >
            <div className="flex items-end h-full">
              <FrameThumb at={at} design={full} fi={n} px={1.5} />
            </div>
            {design.ov[n]?.length ? (
              <div className="text-[8px] text-[#f1a449] leading-none mt-0.5">editado</div>
            ) : null}
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 overflow-auto">
          <canvas
            ref={cvRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="border-2 border-[#2e2e2e] cursor-crosshair touch-none max-w-full"
            style={{ imageRendering: "pixelated", width: f.w * CELL, height: f.h * CELL }}
          />
        </div>
        <div className="lg:w-52 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            <PixelBtn active={tool === "pen"} onClick={() => setTool("pen")}>Lápiz</PixelBtn>
            <PixelBtn active={tool === "eraser"} onClick={() => setTool("eraser")}>Borrar</PixelBtn>
            <PixelBtn active={tool === "fill"} onClick={() => setTool("fill")}>Relleno</PixelBtn>
            <PixelBtn active={tool === "pick"} onClick={() => setTool("pick")}>Cuentagotas</PixelBtn>
          </div>
          <div className="text-[10px] text-[#9c9e8f]">PINTAR CON</div>
          <Swatches design={design} slot={slot} onPick={(v) => { setSlot(v); setTool("pen"); }} />
          <div className="flex flex-wrap gap-1">
            <PixelBtn onClick={undo}>↩ Deshacer</PixelBtn>
            <PixelBtn onClick={resetFrame}>Restaurar cuadro</PixelBtn>
          </div>
          <p className="text-[10px] text-[#9c9e8f] leading-relaxed">
            Retoca un fotograma suelto: lo que pintes aquí solo sale en él, por
            encima de lo pintado en «Pintar».
          </p>
        </div>
      </div>
    </div>
  );
}

// ── editor de paleta ───────────────────────────────────────────────────────
function PaletteEditor({
  design,
  onPalette,
  onPreset,
  onExtra,
}: {
  design: CatDesign;
  onPalette: (ix: number, hex: string) => void;
  onPreset: (palette: string[]) => void;
  onExtra: (extra: string[]) => void;
}) {
  return (
    <div className="grid gap-4">
      <div>
        <div className="text-[10px] text-[#9c9e8f] mb-2">GATOS DE SERIE</div>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p: Preset) => (
            <button
              key={p.id}
              type="button"
              title={p.name}
              onClick={() => onPreset(p.palette)}
              className="flex items-center gap-1 px-2 py-1.5 border-2 border-[#2e2e2e] hover:border-[#f1a449] cursor-pointer"
            >
              {p.palette.slice(0, 3).map((hex, i) => (
                <span key={i} className="w-3.5 h-3.5 inline-block" style={{ background: hex }} />
              ))}
              <span className="text-[10px]">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
        {ROLE_NAMES.map((n, ix) => (
          <label key={n} className="flex items-center gap-3 text-[11px]">
            <input
              type="color"
              value={design.palette[ix]}
              onChange={(e) => onPalette(ix, e.target.value)}
              className="w-8 h-8 border-2 border-[#2e2e2e] bg-transparent cursor-pointer p-0"
            />
            <span className="flex-1">{n}</span>
            <span className="text-[#9c9e8f]">{design.palette[ix]}</span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PixelBtn
          onClick={() => onPalette(1, design.palette[1] === design.palette[0] ? deriveStripes(design.palette[0]) : design.palette[0])}
        >
          {design.palette[1] === design.palette[0] ? "Poner rayas" : "Sin rayas (liso)"}
        </PixelBtn>
      </div>
      <div>
        <div className="text-[10px] text-[#9c9e8f] mb-2">
          COLORES EXTRA (para pintar en «Pintar» y «Cuadros»)
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {design.extra.map((hex, ix) => (
            <input
              key={ix}
              type="color"
              value={hex}
              onChange={(e) => {
                const extra = design.extra.slice();
                extra[ix] = e.target.value;
                onExtra(extra);
              }}
              className="w-8 h-8 border-2 border-[#2e2e2e] bg-transparent cursor-pointer p-0"
            />
          ))}
          {design.extra.length < 4 ? (
            <PixelBtn onClick={() => onExtra([...design.extra, "#ffffff"])}>+ color</PixelBtn>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ── panel de IA (generador con lenguaje) ────────────────────────────────────
const EXAMPLES = [
  "un gato azul con rayas blancas y ojos verdes",
  "siames",
  "gato negro con panza blanca",
  "tricolor",
  "gato morado con manchas rosadas",
  "gris sin rayas",
];

function AiPanel({
  design,
  onApply,
  onNew,
}: {
  design: CatDesign;
  onApply: (p: ParsedCat) => void;
  onNew: (p: ParsedCat) => void;
}) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedCat | null>(null);
  const [msg, setMsg] = useState("");

  const run = () => {
    const p = parsePrompt(text);
    if (!p) {
      setParsed(null);
      setMsg("No entendí nada 😺 prueba con colores y partes: «un gato azul con rayas blancas y ojos verdes».");
      return;
    }
    setMsg("");
    setParsed(p);
  };
  const surprise = () => {
    const p = randomCat();
    setMsg("");
    setParsed(p);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setText(ex)}
            className="px-2 py-1 text-[10px] border-2 border-[#2e2e2e] hover:border-[#f1a449] text-[#9c9e8f] hover:text-[#f9e6c6] cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              run();
            }
          }}
          rows={2}
          placeholder="Describe a tu gato: colores, rayas, manchas, ojos…"
          className="flex-1 bg-[#161616] border-2 border-[#2e2e2e] focus:border-[#f1a449] outline-none text-[#f9e6c6] text-xs p-3 resize-none"
        />
        <div className="flex sm:flex-col gap-2">
          <PixelBtn primary onClick={run}>Generar</PixelBtn>
          <PixelBtn onClick={surprise}>Sorpréndeme</PixelBtn>
        </div>
      </div>
      {msg ? <p className="text-[11px] text-[#f1a449] leading-relaxed">{msg}</p> : null}
      {parsed ? (
        <div className="border-2 border-[#2e2e2e] p-3 flex flex-wrap items-center gap-3">
          <div className="flex gap-1">
            {parsed.palette.map((hex, i) => (
              <span key={i} className="w-6 h-6 inline-block border border-[#0b0b0b]" style={{ background: hex }} />
            ))}
          </div>
          <div className="flex-1 min-w-[10rem]">
            <div className="text-[12px] text-[#f9e6c6] capitalize">{parsed.label}</div>
            <div className="text-[10px] text-[#9c9e8f]">se llamaría «{parsed.name}»</div>
          </div>
          <div className="flex gap-2">
            <PixelBtn primary onClick={() => onApply(parsed)}>
              Aplicar a «{design.name}»
            </PixelBtn>
            <PixelBtn onClick={() => onNew(parsed)}>Como gato nuevo</PixelBtn>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ── vista previa ───────────────────────────────────────────────────────────
function Preview({ designs }: { designs: CatDesign[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const api = useRef<PetApi | null>(null);
  useEffect(() => {
    if (!cv.current || !wrap.current) return;
    api.current = W().PixelDeskPet.init({
      mode: "preview",
      img: ATLAS_URL,
      canvas: cv.current,
      container: wrap.current,
      designs,
      bg: "#0b0b0b",
    });
    return () => {
      api.current?.destroy();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    api.current?.setDesigns(designs);
  }, [designs]);
  return (
    <div ref={wrap} className="relative h-40 sm:h-52 overflow-hidden bg-[#0b0b0b]">
      <canvas ref={cv} className="block" />
    </div>
  );
}

// ── componente principal ───────────────────────────────────────────────────
export default function PixelDesk() {
  const [designs, setDesigns] = useState<CatDesign[]>(() => {
    const saved = loadDesigns();
    if (saved) return saved;
    return [designFrom(PRESETS[0]), designFrom(PRESETS[1])];
  });
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState<"colores" | "pintar" | "cuadros" | "ia">("colores");
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [gen, setGen] = useState<{ src: string; kb: string } | null>(null);
  const [genMsg, setGenMsg] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  const current = designs[Math.min(sel, designs.length - 1)];

  // Lo pintado en el modelo, llevado a los cuadros. Por gato, para no repetir los que no cambian.
  const spread = useRef(new WeakMap<CatDesign, CatDesign>());
  const full = useMemo(() => {
    if (!atlas) return designs;
    const roles = atlas.grids.map((g) => g.role);
    return designs.map((d) => {
      let f = spread.current.get(d);
      if (!f) spread.current.set(d, (f = spreadSkin(d, atlas.skin, atlas.frames, roles)));
      return f;
    });
  }, [designs, atlas]);
  const fullCurrent = full[Math.min(sel, full.length - 1)];

  useEffect(() => {
    saveDesigns(designs);
  }, [designs]);

  // decodifica el atlas una sola vez
  useEffect(() => {
    let dead = false;
    Promise.all([loadImage(ATLAS_URL), loadImage(SKIN_URL)]).then(([img, map]) => {
      if (dead) return;
      const u = W().PixelDeskPet.utils;
      const P = u.parseData(W().PixelDeskData);
      const { frames } = P as Atlas;
      const { data, width } = pixelsOf(map);
      setAtlas({ grids: u.decode(img, P), skin: readSkinMap(data, width, frames, CELLS), frames, utils: u });
    }, (e: Error) => { if (!dead) setLoadError(e.message); });
    return () => {
      dead = true;
    };
  }, []);

  const update = useCallback((ix: number, patch: Partial<CatDesign>) => {
    setDesigns((ds) => ds.map((d, j) => (j === ix ? { ...d, ...patch } : d)));
  }, []);

  const setPalette = (ix: number, hex: string) =>
    update(sel, { palette: current.palette.map((c, j) => (j === ix ? normalizeHex(hex) : c)) });

  const setOv = (fi: number, entries: [number, number, number][]) => {
    const ov = { ...current.ov };
    if (entries.length) ov[fi] = entries;
    else delete ov[fi];
    update(sel, { ov });
  };

  const addPreset = (p: Preset) => {
    setDesigns((ds) => [...ds, designFrom(p)]);
    setSel(designs.length);
  };
  const duplicate = () => {
    setDesigns((ds) => [...ds, cloneDesign(current)]);
    setSel(designs.length);
  };
  const remove = (ix: number) => {
    if (designs.length <= 1) return;
    setDesigns((ds) => ds.filter((_, j) => j !== ix));
    setSel((s) => Math.max(0, Math.min(s, designs.length - 2)));
  };

  const applyParsed = (p: ParsedCat, asNew: boolean) => {
    if (asNew) {
      setDesigns((ds) => [...ds, toDesign(p)]);
      setSel(designs.length);
    } else {
      update(sel, toDesign(p, current));
    }
  };

  const picker = useRef<HTMLInputElement>(null);
  const [fileMsg, setFileMsg] = useState("");
  const exportCat = () => {
    const slug = current.name.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || "gato";
    downloadText(JSON.stringify(packDesign(fullCurrent)), slug + ".json", "application/json");
    setFileMsg(`«${current.name}» va en ${slug}.json. Ahora ábrelo desde Pixel Desk.`);
  };
  const importCats = async (file: File | undefined) => {
    if (!file) return;
    const found = file.size > 8 << 20 ? [] : parseDesigns(await file.text());
    if (!found.length) {
      setFileMsg("Ese archivo no trae ningún gato de Pixel Desk.");
      return;
    }
    setDesigns((ds) => [...ds, ...found]);
    setSel(designs.length);
    setFileMsg("Llegó: " + found.map((d) => d.name).join(", "));
  };

  const generate = async () => {
    setBusy(true);
    setGenMsg("");
    try {
      const src = await buildPetFile(full);
      setGen({ src, kb: (src.length / 1024).toFixed(0) });
      setShowCode(false);
    } catch (e) {
      setGenMsg("Algo falló armando el archivo: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const doCopy = async () => {
    if (!gen) return;
    const ok = await copyText(gen.src);
    setGenMsg(
      ok
        ? "¡Copiado! Pégalo en un archivo gato.html (Bloc de notas sirve) y ábrelo en el navegador."
        : "Tu navegador no dejó copiar: usa «Ver el código», selecciónalo todo y copia a mano."
    );
  };

  const fonts = { fontFamily: "'Silkscreen', monospace" } as const;
  const display = { fontFamily: "'Press Start 2P', monospace" } as const;

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#f9e6c6] pb-16">
      <header className="max-w-4xl mx-auto px-4 pt-6 pb-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <a href="/" className="text-[#f1a449] hover:text-[#f9e6c6] text-xs" style={fonts}>
          ← INICIO
        </a>
        <h1 className="text-lg sm:text-xl text-[#f1a449]" style={display}>
          PIXEL DESK
        </h1>
        <p className="text-[10px] text-[#9c9e8f] w-full sm:w-auto sm:ml-auto">
          gatos pixel-art que caminan por tu pantalla · manual o con IA
        </p>
      </header>

      <div className="border-y-2 border-[#2e2e2e]">
        <div className="max-w-4xl mx-auto">
          <Preview designs={full} />
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 grid gap-8 mt-8">
        {/* ── tus gatos ── */}
        <section>
          <h2 className="text-[#f1a449] text-sm mb-3" style={fonts}>
            TUS GATOS
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {full.map((d, ix) => (
              <div
                key={d.id}
                onClick={() => setSel(ix)}
                className={
                  "relative border-2 p-2 cursor-pointer flex flex-col items-center gap-1 " +
                  (ix === sel ? "border-[#f1a449] bg-[#161616]" : "border-[#2e2e2e] bg-[#0b0b0b] hover:border-[#49433e]")
                }
              >
                {atlas ? <FrameThumb at={atlas} design={d} fi={0} px={2} /> : <div className="h-[72px]" />}
                <input
                  value={d.name}
                  onChange={(e) => update(ix, { name: e.target.value.slice(0, 18) })}
                  className="w-full text-center text-[11px] bg-transparent border-b border-[#2e2e2e] focus:border-[#f1a449] outline-none py-0.5"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(ix);
                  }}
                  disabled={designs.length <= 1}
                  title="Despedir"
                  className="absolute top-1 right-1 text-[#9c9e8f] hover:text-[#ff5f57] text-xs cursor-pointer disabled:opacity-30"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1 mt-3">
            <span className="text-[10px] text-[#9c9e8f] mr-1">AÑADIR:</span>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addPreset(p)}
                className="px-2 py-1 text-[10px] border-2 border-[#2e2e2e] hover:border-[#f1a449] cursor-pointer"
              >
                + {p.name}
              </button>
            ))}
            <button
              type="button"
              onClick={duplicate}
              className="px-2 py-1 text-[10px] border-2 border-[#2e2e2e] hover:border-[#f1a449] cursor-pointer"
            >
              + clon de «{current.name}»
            </button>
          </div>
        </section>

        {/* ── editor ── */}
        <section>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <h2 className="text-[#f1a449] text-sm" style={fonts}>
              DISEÑA A «{(current.name || "michi").toUpperCase()}»
            </h2>
            <div className="flex gap-1 ml-auto">
              {(["colores", "pintar", "cuadros", "ia"] as const).map((t) => (
                <PixelBtn key={t} active={tab === t} onClick={() => setTab(t)}>
                  {{ colores: "Colores", pintar: "Pintar", cuadros: "Cuadros", ia: "IA" }[t]}
                </PixelBtn>
              ))}
            </div>
          </div>

          <div className="border-2 border-[#2e2e2e] p-4 bg-[#0b0b0b]">
            {tab === "colores" ? (
              <PaletteEditor
                design={current}
                onPalette={setPalette}
                onPreset={(palette) => update(sel, { palette: palette.map(normalizeHex) })}
                onExtra={(extra) => update(sel, { extra })}
              />
            ) : null}
            {tab === "pintar" ? (
              <>
                <SkinEditor
                  key={current.id}
                  cells={CELLS}
                  design={current}
                  onSkin={(skin) => update(sel, { skin })}
                  onExtra={(extra) => update(sel, { extra })}
                />
                {atlas ? (
                  <div className="flex flex-wrap items-end gap-4 mt-4 pt-4 border-t-2 border-[#2e2e2e]">
                    {SAMPLES.map((n) => <FrameThumb key={n} at={atlas} design={fullCurrent} fi={n} px={2} />)}
                  </div>
                ) : null}
              </>
            ) : null}
            {tab === "cuadros" ? (
              atlas ? (
                <PixelEditor at={atlas} design={current} full={fullCurrent} onOv={setOv} />
              ) : (
                <p className="text-xs text-[#9c9e8f]">{loadError || "Cargando los sprites del gato…"}</p>
              )
            ) : null}
            {tab === "ia" ? (
              <AiPanel
                design={current}
                onApply={(p) => applyParsed(p, false)}
                onNew={(p) => applyParsed(p, true)}
              />
            ) : null}
          </div>
        </section>

        {/* ── generar ── */}
        <section className="border-t-2 border-[#2e2e2e] pt-6">
          <h2 className="text-[#f1a449] text-sm mb-3" style={fonts}>
            TU ARCHIVO PIXEL-DESK
          </h2>
          <p className="text-xs text-[#9c9e8f] leading-relaxed max-w-2xl mb-4">
            Un solo archivo <b className="text-[#f9e6c6]">.html</b> con tus {designs.length} gato
            {designs.length > 1 ? "s" : ""} dentro: sin three.js, sin fuentes externas, sin
            internet. Ábrelo en cualquier compu vieja o celular, y con el botón ⚙ de dentro
            puedes copiarlo entero para pasárselo a quien quieras.
          </p>
          <PixelBtn primary onClick={generate} disabled={busy}>
            {busy ? "Horneando…" : `CREAR pixel-desk-gato.html (${designs.length} gato${designs.length > 1 ? "s" : ""})`}
          </PixelBtn>
        </section>

        {/* ── a pixel-desk ── */}
        <section className="border-t-2 border-[#2e2e2e] pt-6">
          <h2 className="text-[#f1a449] text-sm mb-3" style={fonts}>
            LLÉVALO A TU ESCRITORIO O CELULAR
          </h2>
          <p className="text-xs text-[#9c9e8f] leading-relaxed max-w-2xl mb-4">
            Guarda a «{current.name}» y ábrelo desde Pixel Desk. En Linux: clic derecho en la pared →{" "}
            <b className="text-[#f9e6c6]">Traer uno del creador</b>. En Android: abre la app →{" "}
            <b className="text-[#f9e6c6]">Cambiar de gato</b>. Sus colores siguen la luz del día.
          </p>
          <div className="flex flex-wrap gap-2">
            <PixelBtn primary onClick={exportCat}>GUARDAR A «{current.name.toUpperCase()}» (.json)</PixelBtn>
            <PixelBtn onClick={() => picker.current?.click()}>Abrir un gato guardado</PixelBtn>
            <input
              ref={picker}
              type="file"
              accept=".json,.html"
              className="hidden"
              onChange={(e) => {
                importCats(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          {fileMsg ? <p role="status" className="text-[11px] text-[#f1a449] mt-3">{fileMsg}</p> : null}
        </section>

        <footer className="border-t-2 border-[#2e2e2e] pt-4 text-[10px] text-[#9c9e8f] leading-relaxed">
          Los sprites salen de <a className="text-[#f1a449] hover:text-[#f9e6c6]" href="https://github.com/xeland314/pixel-desk" target="_blank" rel="noopener">pixel-desk</a>,
          el escritorio pixel-art para Linux. Hecho por <span className="text-[#f9e6c6]">@xeland314</span>.
        </footer>
      </main>

      {/* ── modal de generación ── */}
      {gen ? (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
          onClick={() => setGen(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] flex flex-col gap-3 bg-[#0b0b0b] border-4 border-[#f9e6c6] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[#f1a449] text-xs tracking-widest" style={fonts}>
              ¡LISTO! {gen.kb} KB DE PURA MASCOTA
            </h3>
            <p className="text-[11px] text-[#9c9e8f] leading-relaxed">
              <b className="text-[#f9e6c6]">Copiar</b> y pegar en un <b className="text-[#f9e6c6]">gato.html</b> con
              cualquier editor de texto (el Bloc de notas sirve), o <b className="text-[#f9e6c6]">descargar</b> directo.
              Ábrelo con doble clic: el gato camina, hace siestas de 8 minutos, panza arriba y
              de noche duerme hasta la mañana. En el ⚙ de la esquina está «Copiar el archivo»
              para compartirlo desde cualquier equipo.
            </p>
            <div className="flex flex-wrap gap-2">
              <PixelBtn primary onClick={doCopy}>Copiar el archivo</PixelBtn>
              <PixelBtn onClick={() => downloadText(gen.src)}>Descargar .html</PixelBtn>
              <PixelBtn onClick={() => setShowCode((v) => !v)}>{showCode ? "Ocultar código" : "Ver el código"}</PixelBtn>
              <PixelBtn onClick={() => setGen(null)}>Cerrar</PixelBtn>
            </div>
            {genMsg ? <p className="text-[11px] text-[#f1a449] leading-relaxed">{genMsg}</p> : null}
            {showCode ? (
              <textarea
                readOnly
                value={gen.src}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-h-[220px] w-full bg-[#161616] border-2 border-[#2e2e2e] text-[#f9e6c6] text-[10px] leading-relaxed p-2 font-mono"
                spellCheck={false}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
