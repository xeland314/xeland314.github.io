import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  casosDisponibles, DIFICULTADES, generarEjercicio, nuevaSemilla,
  type Dificultad, type Ejercicio, type Filtro,
} from "../ejercicios";
import { formatearFicha, FORMAS, type Forma } from "../estrategias";
import { renderFicha, renderPregunta, renderTablero } from "../tablero";
import Dibujo from "./Dibujo";
import Explicacion, { capital, PISTAS } from "./Explicacion";
import { CAMPO, chip, ETIQUETA, PANEL, PRIMARIO, SECUNDARIO, TARJETA, TITULO } from "../../shared/estilos";

const NOMBRE_FORMA: Record<Forma, string> = {
  fila: "Fila", matriz: "Matriz", circular: "Circular", cascada: "Cascada",
};
const NIVELES = [1, 2, 3] as Dificultad[];

function desdeEnlace(): Ejercicio | null {
  const p = new URLSearchParams(window.location.hash.slice(1));
  const caso = p.get("caso");
  if (!caso) return null;
  try {
    return generarEjercicio({ caso }, Number(p.get("n")) || nuevaSemilla());
  } catch {
    return null; // caso inexistente: se ignora el enlace
  }
}

async function descargarPNG(e: Ejercicio) {
  const url = URL.createObjectURL(new Blob([renderPregunta(e.tablero, e.opciones)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth * 2;
    canvas.height = img.naturalHeight * 2;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `domino-${e.caso.id}-${e.semilla}.png`;
    a.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Hoja para imprimir o guardar como PDF: preguntas y, en página aparte, las soluciones. */
function Hoja({ ejercicios }: { ejercicios: Ejercicio[] }) {
  return createPortal(
    <div className="hoja-dominos">
      <style>{`
        .hoja-dominos { display: none; }
        @media print {
          body > *:not(.hoja-dominos) { display: none !important; }
          html, body { background: #fff !important; }
          .hoja-dominos { display: block; color: #111; font: 11pt Inter, Arial, sans-serif; }
          .hoja-dominos h2 { font-size: 16pt; font-weight: 800; margin-bottom: 6mm; }
          .hoja-dominos .preguntas { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }
          .hoja-dominos .pregunta { break-inside: avoid; }
          .hoja-dominos svg { max-width: 100%; max-height: 88mm; height: auto; }
          .hoja-dominos .soluciones { break-before: page; }
          .hoja-dominos li { break-inside: avoid; margin-bottom: 3mm; }
        }
      `}</style>
      <h2>Razonamiento abstracto: dominós</h2>
      <p style={{ marginBottom: "6mm" }}>Nombre: ______________________________ Fecha: ______________</p>
      <div className="preguntas">
        {ejercicios.map((e, i) => (
          <div className="pregunta" key={e.semilla}>
            <b>{i + 1}. ¿Qué ficha falta?</b>
            <Dibujo svg={renderPregunta(e.tablero, e.opciones)} />
          </div>
        ))}
      </div>
      <div className="soluciones">
        <h2>Soluciones</h2>
        <ol>
          {ejercicios.map((e, i) => (
            <li key={e.semilla}>
              <b>{i + 1}. {e.correcta} ({formatearFicha(e.hallazgo.ficha)}).</b> {capital(e.hallazgo.regla)}, {e.hallazgo.detalle}. Arriba: {e.hallazgo.cuentas[0]}. Abajo: {e.hallazgo.cuentas[1]}.
            </li>
          ))}
        </ol>
      </div>
    </div>,
    document.body,
  );
}

export default function Practica() {
  const [enlazado] = useState(desdeEnlace);
  // Quien llega desde una guía sigue practicando esa misma estrategia.
  const [filtro, setFiltro] = useState<Filtro>(() =>
    enlazado
      ? { forma: enlazado.caso.forma, dificultad: enlazado.caso.dificultad, caso: enlazado.caso.id }
      : { dificultad: 1 });
  const [e, setE] = useState<Ejercicio>(() => enlazado ?? generarEjercicio({ dificultad: 1 }, nuevaSemilla()));
  const [pasos, setPasos] = useState(0);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [puntos, setPuntos] = useState({ bien: 0, total: 0, racha: 0 });
  const [cantidad, setCantidad] = useState(6);
  const [hoja, setHoja] = useState<Ejercicio[]>([]);
  const [copiado, setCopiado] = useState(false);
  const tarjeta = useRef<HTMLDivElement>(null);

  const resuelto = marcadas.includes(e.correcta);
  const revelado = resuelto || pasos >= PISTAS.length;
  const ultima = marcadas[marcadas.length - 1];
  const error = e.opciones.find((o) => o.letra === ultima)?.error;

  const mostrar = useCallback((nuevo: Ejercicio) => {
    setE(nuevo);
    setPasos(0);
    setMarcadas([]);
    setCopiado(false);
  }, []);

  const otro = useCallback(() => mostrar(generarEjercicio(filtro, nuevaSemilla())), [filtro, mostrar]);

  const cambiar = (f: Filtro) => {
    // Si la combinación no existe (p. ej. cascada básica), se suelta el otro filtro.
    const valido = casosDisponibles(f).length ? f : { ...f, dificultad: undefined };
    setFiltro(valido);
    mostrar(generarEjercicio(valido, nuevaSemilla()));
  };

  const responder = useCallback((letra: string) => {
    if (revelado || marcadas.includes(letra)) return;
    // Solo puntúa el primer intento.
    if (marcadas.length === 0) {
      const bien = letra === e.correcta;
      setPuntos((p) => ({ bien: p.bien + Number(bien), total: p.total + 1, racha: bien ? p.racha + 1 : 0 }));
    }
    setMarcadas([...marcadas, letra]);
    if (letra === e.correcta) setPasos(PISTAS.length);
  }, [e, marcadas, revelado]);

  const pista = useCallback(() => setPasos((p) => Math.min(p + 1, PISTAS.length)), []);

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if ((ev.target as HTMLElement).closest?.("input, select, textarea")) return;
      const k = ev.key.toUpperCase();
      if (e.opciones.some((o) => o.letra === k)) responder(k);
      else if (k === "P") pista();
      else if (k === "N") otro();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [e, responder, pista, otro]);

  // La hoja debe estar en el DOM antes de abrir el diálogo de impresión.
  useEffect(() => {
    if (hoja.length) window.print();
  }, [hoja]);

  const copiarEnlace = async () => {
    const url = `${window.location.origin}/dominos/practica/#caso=${e.caso.id}&n=${e.semilla}`;
    window.history.replaceState(window.history.state, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {
      setCopiado(false); // sin permiso de portapapeles, queda en la barra de direcciones
    }
  };

  const pantallaCompleta = () =>
    document.fullscreenElement ? document.exitFullscreen() : tarjeta.current?.requestFullscreen?.();

  const casos = casosDisponibles({ forma: filtro.forma, dificultad: filtro.dificultad });

  return (
    <div className="space-y-6">
      <section className={`${TARJETA} space-y-4`} aria-label="Filtros">
        <div className="grid lg:grid-cols-3 gap-4">
          <div>
            <p className={ETIQUETA}>Forma</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!filtro.forma} className={chip(!filtro.forma)} onClick={() => cambiar({ dificultad: filtro.dificultad })}>Todas</button>
              {FORMAS.map((f) => (
                <button key={f} type="button" aria-pressed={filtro.forma === f} className={chip(filtro.forma === f)} onClick={() => cambiar({ forma: f, dificultad: filtro.dificultad })}>
                  {NOMBRE_FORMA[f]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className={ETIQUETA}>Dificultad</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!filtro.dificultad} className={chip(!filtro.dificultad)} onClick={() => cambiar({ forma: filtro.forma })}>Todas</button>
              {NIVELES.map((d) => (
                <button
                  key={d} type="button" aria-pressed={filtro.dificultad === d}
                  disabled={!casosDisponibles({ forma: filtro.forma, dificultad: d }).length}
                  className={`${chip(filtro.dificultad === d)} disabled:opacity-40 disabled:cursor-not-allowed`}
                  onClick={() => cambiar({ forma: filtro.forma, dificultad: d })}
                >
                  {DIFICULTADES[d]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="caso" className={ETIQUETA}>Estrategia</label>
            <select
              id="caso" className={CAMPO} value={filtro.caso ?? ""}
              onChange={(ev) => cambiar({ ...filtro, caso: ev.target.value || undefined })}
            >
              <option value="">Sorpresa ({casos.length} posibles)</option>
              {casos.map((c) => <option key={c.id} value={c.id}>{NOMBRE_FORMA[c.forma]}: {c.nombre}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section ref={tarjeta} className={`${TARJETA} fullscreen:rounded-none fullscreen:overflow-auto`} aria-label="Ejercicio">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-xl font-black tracking-tight text-gray-900 dark:text-white">¿Qué ficha falta?</h2>
          <p className="text-xs font-mono text-gray-600 dark:text-gray-400" aria-live="polite">
            {NOMBRE_FORMA[e.caso.forma]} · {DIFICULTADES[e.caso.dificultad]} · {puntos.bien}/{puntos.total} al primer intento · racha {puntos.racha}
          </p>
        </div>

        <div className={`grid gap-6 ${pasos > 0 ? "lg:grid-cols-2" : ""}`}>
          <div>
            <Dibujo
              className={`${PANEL} p-4`}
              svg={renderTablero(e.tablero, {
                recorrido: pasos > 0 ? e.hallazgo.recorrido : undefined,
                revelar: revelado ? e.hallazgo.ficha : undefined,
              })}
            />
            <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto">
              {e.opciones.map((o) => {
                const mal = marcadas.includes(o.letra) && o.error;
                const bien = revelado && !o.error;
                return (
                  <button
                    key={o.letra} type="button" onClick={() => responder(o.letra)}
                    disabled={revelado || Boolean(mal)}
                    aria-label={`Opción ${o.letra}: ${o.ficha[0]} arriba y ${o.ficha[1]} abajo${bien ? ", correcta" : mal ? ", incorrecta" : ""}`}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-colors ${
                      bien ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                      : mal ? "border-red-400 bg-red-50 dark:bg-red-950/40 opacity-70"
                      : "border-gray-200 dark:border-gray-700 enabled:hover:border-rose-500 enabled:cursor-pointer"
                    }`}
                  >
                    <span className="text-sm font-black text-gray-900 dark:text-white">{o.letra}{bien ? " ✓" : mal ? " ✗" : ""}</span>
                    <Dibujo svg={renderFicha(o.ficha)} className="w-12 max-w-full" />
                  </button>
                );
              })}
            </div>
            <p className="mt-4 min-h-6 text-center text-sm font-semibold" role="status">
              {resuelto ? <span className="text-emerald-700 dark:text-emerald-300">¡Correcto! Es la {e.correcta}: {e.caso.nombre.toLowerCase()}.</span>
                : revelado ? <span className="text-gray-700 dark:text-gray-300">La respuesta es la {e.correcta}.</span>
                : error ? <span className="text-red-700 dark:text-red-300">{error}</span>
                : null}
            </p>
          </div>

          {pasos > 0 && (
            <div>
              <Explicacion hallazgo={e.hallazgo} pasos={pasos} />
              {revelado && (
                <a href={`/dominos/patterns/${e.caso.guia}/`} className="mt-4 inline-block text-sm font-semibold text-rose-700 dark:text-rose-300 hover:underline">
                  Ver la guía de esta estrategia →
                </a>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 pt-5 border-t border-gray-200 dark:border-gray-800 flex flex-wrap gap-2">
          <button type="button" className={PRIMARIO} onClick={otro}>Otro ejercicio</button>
          <button type="button" className={SECUNDARIO} onClick={pista} disabled={revelado}>
            {revelado ? "Solución completa" : `Pista ${pasos + 1}: ${PISTAS[pasos].toLowerCase()}`}
          </button>
          <button type="button" className={SECUNDARIO} onClick={pantallaCompleta}>Pantalla completa</button>
          <button type="button" className={SECUNDARIO} onClick={copiarEnlace}>{copiado ? "Enlace copiado" : "Copiar enlace"}</button>
          <button type="button" className={SECUNDARIO} onClick={() => descargarPNG(e)}>Descargar PNG</button>
        </div>
        <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">Teclado: A–D responder · P pista · N otro ejercicio.</p>
      </section>

      <section className={TARJETA}>
        <h2 className={`${TITULO} mb-2`}>Hoja para clase</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 max-w-3xl">
          Arma una hoja con los filtros de arriba, lista para imprimir o guardar como PDF. Las soluciones explicadas salen en
          una página aparte.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="cantidad" className={ETIQUETA}>Ejercicios</label>
            <select id="cantidad" className={CAMPO} value={cantidad} onChange={(ev) => setCantidad(Number(ev.target.value))}>
              {[4, 6, 10, 20].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <button
            type="button" className={PRIMARIO}
            onClick={() => setHoja(Array.from({ length: cantidad }, () => generarEjercicio(filtro, nuevaSemilla())))}
          >
            Imprimir hoja
          </button>
        </div>
      </section>
      {hoja.length > 0 && <Hoja ejercicios={hoja} />}
    </div>
  );
}
