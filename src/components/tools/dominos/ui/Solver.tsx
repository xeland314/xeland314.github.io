import { useEffect, useMemo, useState } from "react";
import { formatearFicha, formatearTablero, resolver, type Resultado } from "../estrategias";
import { GUIA_POR_REGLA } from "../guia";
import { renderFicha, renderTablero } from "../tablero";
import Dibujo from "./Dibujo";
import Explicacion from "./Explicacion";
import { CAMPO, chip, ETIQUETA, PANEL, TARJETA, TITULO } from "../../shared/estilos";

const EJEMPLOS = [
  ["d01d12d23", "Salto constante"],
  ["d11d12d23d35", "Serie aditiva"],
  ["d01d56d13d44d25d32", "Intercaladas"],
  ["d00d11d11d22", "Dos reglas posibles"],
  ["d06d15d24/d15d24d33/d24d33d??", "Matriz"],
  ["d12d23d35/d31d12d43/d22d14d??", "Matriz con suma"],
  ["circular:d12d30d45d54d36d??", "Circular"],
  ["cascada:d01/d23d12/d34d45d??", "Cascada"],
];

export default function Solver() {
  const [texto, setTexto] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get("s") ?? EJEMPLOS[0][0],
  );
  const [elegida, setElegida] = useState(0);
  useEffect(() => setElegida(0), [texto]);

  const { r, error } = useMemo((): { r?: Resultado; error?: string } => {
    try {
      return { r: resolver(texto) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [texto]);

  const h = r?.hallazgos[elegida] ?? r?.hallazgos[0];

  return (
    <div className={TARJETA}>
      <label htmlFor="notacion" className={ETIQUETA}>Tablero en notación dXY</label>
      <input
        id="notacion"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        aria-describedby="ayuda-notacion"
        className={`${CAMPO} font-mono !text-base !py-3`}
      />
      <p id="ayuda-notacion" className="mt-2 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
        <code>d34</code> es 3 arriba y 4 abajo; <code>d??</code> es la incógnita y puede ir en cualquier lugar. Separa
        filas con <code>/</code> y empieza con <code>circular:</code> o <code>cascada:</code> para esas formas.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {EJEMPLOS.map(([n, nombre]) => (
          <button key={n} type="button" title={n} className={chip(texto === n)} onClick={() => setTexto(n)}>
            {nombre}
          </button>
        ))}
      </div>

      <div className="mt-6" aria-live="polite">
        {error && (
          <p className="p-4 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 text-sm">
            {error}
          </p>
        )}
        {r && (
          <div className="space-y-5">
            <Dibujo
              className={`${PANEL} p-4`}
              svg={renderTablero(r.tablero, { recorrido: h?.recorrido, revelar: h?.ficha })}
            />
            {r.motivo && (
              <p className="p-4 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 text-sm">
                {r.motivo}
              </p>
            )}
            {r.hallazgos.length > 0 && (
              <div>
                <h2 className={`${TITULO} mb-3`}>
                  {r.hallazgos.length > 1 ? "Respuestas posibles, de la regla más simple a la más compleja" : "Respuesta"}
                </h2>
                <div className="flex flex-wrap gap-3">
                  {r.hallazgos.map((x, i) => (
                    <button
                      key={formatearFicha(x.ficha)}
                      type="button"
                      aria-pressed={x === h}
                      onClick={() => setElegida(i)}
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 text-left cursor-pointer ${
                        x === h
                          ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30"
                          : "border-gray-200 dark:border-gray-700 hover:border-rose-300"
                      }`}
                    >
                      <Dibujo svg={renderFicha(x.ficha)} className="w-9" />
                      <span>
                        <span className="block font-mono font-bold text-gray-900 dark:text-white">{formatearFicha(x.ficha)}</span>
                        <span className="block text-xs text-gray-600 dark:text-gray-400">{x.regla}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {h && (
              <>
                <Explicacion hallazgo={h} />
                <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <a className="hover:underline" href={`/dominos/patterns/${GUIA_POR_REGLA[h.regla]}/`}>Ver la guía de esta regla →</a>
                  <a className="hover:underline" href={`#s=${encodeURIComponent(formatearTablero(r.tablero))}`}>Enlace a este tablero</a>
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
