import { conSigno, mod7, type Hallazgo, type Serie } from "../estrategias";
import { PANEL } from "../../shared/estilos";

/** Arriba siempre azul, abajo siempre ámbar: en la serie, en la rueda y en la cuenta. */
const TONOS = [
  {
    texto: "text-sky-700 dark:text-sky-300",
    valor: "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100",
    trazo: "stroke-sky-600 dark:stroke-sky-400",
    relleno: "fill-sky-600 dark:fill-sky-400",
  },
  {
    texto: "text-amber-700 dark:text-amber-300",
    valor: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100",
    trazo: "stroke-amber-600 dark:stroke-amber-400",
    relleno: "fill-amber-600 dark:fill-amber-400",
  },
];

function LineaSerie({ serie, tono, revelar }: { serie: Serie; tono: number; revelar: boolean }) {
  return (
    <div>
      <p className={`text-xs font-bold mb-2 ${TONOS[tono].texto}`}>{serie.nombre}</p>
      <div className="flex flex-wrap items-center gap-y-2">
        {serie.valores.map((v, i) => {
          const hueco = serie.huecos.includes(i);
          return (
            <span key={i} className="flex items-center">
              {i > 0 && (
                <span className="min-w-7 px-1 text-center text-xs font-mono font-bold text-gray-500 dark:text-gray-400">
                  {serie.enlaces[i - 1] || "·"}
                </span>
              )}
              <span
                className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center font-mono font-bold ${
                  hueco ? "border-rose-500 bg-rose-600 text-white" : TONOS[tono].valor
                }`}
              >
                {hueco && !revelar ? "?" : v}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

const punto = (v: number, r: number): [number, number] => {
  const a = ((v / 7) * 360 - 90) * (Math.PI / 180);
  return [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
};

/** Los valores 0 a 6 en círculo: después del 6 se vuelve al blanco, contando salto a salto. */
export function RuedaMod7({ desde, salto, tono }: { desde: number; salto: number; tono: number }) {
  const s = conSigno(salto);
  const hasta = mod7(desde + s);
  const sentido = s < 0 ? -1 : 1;
  const t = TONOS[tono];
  return (
    <svg
      viewBox="0 0 200 200"
      className="w-40 h-40 shrink-0"
      role="img"
      aria-label={`Rueda módulo 7: desde ${desde}, ${Math.abs(s)} ${s < 0 ? "hacia atrás" : "hacia adelante"}, se llega a ${hasta}`}
    >
      <circle cx="100" cy="100" r="66" fill="none" strokeWidth="2" className="stroke-gray-300 dark:stroke-gray-700" />
      {Array.from({ length: Math.abs(s) }, (_, i) => {
        const [x1, y1] = punto(desde + sentido * (i + 0.24), 84);
        const [x2, y2] = punto(desde + sentido * (i + 0.76), 84);
        const [cx, cy] = punto(desde + sentido * (i + 0.5), 104);
        // Punta de flecha según la tangente final de la curva
        const a = Math.atan2(y2 - cy, x2 - cx);
        const ala = (g: number) => `${x2 - 9 * Math.cos(a + g)} ${y2 - 9 * Math.sin(a + g)}`;
        return (
          <g key={i}>
            <path d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`} fill="none" strokeWidth="3" className={t.trazo} />
            <path d={`M${ala(0.5)} L${x2} ${y2} L${ala(-0.5)} Z`} className={t.relleno} />
          </g>
        );
      })}
      {Array.from({ length: 7 }, (_, v) => {
        const [x, y] = punto(v, 66);
        const lleno = v === hasta || v === desde;
        return (
          <g key={v}>
            <circle
              cx={x} cy={y} r="15" strokeWidth="2"
              className={
                v === hasta ? "fill-rose-600 stroke-rose-600"
                : v === desde ? `${t.relleno} ${t.trazo}`
                : "fill-white stroke-gray-300 dark:fill-gray-900 dark:stroke-gray-600"
              }
            />
            <text
              x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="700"
              className={lleno ? "fill-white dark:fill-gray-950" : "fill-gray-700 dark:fill-gray-200"}
            >
              {v}
            </text>
          </g>
        );
      })}
      <text x="100" y="100" textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="800" className={t.relleno}>
        {s < 0 ? `−${-s}` : `+${s}`}
      </text>
    </svg>
  );
}

/** Último salto hacia el hueco de cada mitad, si la regla va por saltos. */
function saltoHacia(h: Hallazgo, mitad: number): { desde: number; salto: number } | null {
  const dos = h.series.length === 2;
  const s = h.series[dos ? mitad : 0];
  const i = s.huecos[dos ? 0 : mitad];
  const vecino = i > 0 ? i - 1 : 1;
  if (!/^[+−]\d$/.test(s.enlaces[Math.min(i, vecino)])) return null;
  return { desde: s.valores[vecino], salto: s.valores[i] - s.valores[vecino] };
}

export const capital = (t: string) => t[0].toUpperCase() + t.slice(1);

export const PISTAS = ["Dónde mirar", "Las series", "La cuenta"];

/** Pasos: 1 = la regla en palabras, 2 = las series con sus saltos, 3 = la cuenta módulo 7. */
export default function Explicacion({ hallazgo, pasos = 3 }: { hallazgo: Hallazgo; pasos?: number }) {
  const lectura = hallazgo.detalle.split(": la mitad")[0];
  return (
    <ol className="space-y-4">
      {pasos >= 1 && (
        <li className={`${PANEL} p-4`}>
          <p className="text-sm font-bold text-gray-900 dark:text-white mb-1">1. {PISTAS[0]}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {pasos === 1 ? (
              <>Los números rojos marcan qué fichas mirar y en qué orden ({lectura.split(":")[0]}).</>
            ) : (
              <>
                <b>{capital(hallazgo.regla)}.</b> {capital(hallazgo.detalle)}.
              </>
            )}
          </p>
        </li>
      )}
      {pasos >= 2 && (
        <li className={`${PANEL} p-4`}>
          <p className="text-sm font-bold text-gray-900 dark:text-white mb-3">2. {PISTAS[1]}</p>
          <div className="space-y-4">
            {hallazgo.series.map((s, i) => (
              <LineaSerie key={s.nombre} serie={s} tono={i} revelar={pasos >= 3} />
            ))}
          </div>
        </li>
      )}
      {pasos >= 3 && (
        <li className={`${PANEL} p-4`}>
          <p className="text-sm font-bold text-gray-900 dark:text-white mb-3">3. {PISTAS[2]}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {hallazgo.cuentas.map((c, k) => {
              const salto = saltoHacia(hallazgo, k);
              return (
                <div key={k} className="flex flex-col items-center gap-2 text-center">
                  <p className={`text-xs font-bold ${TONOS[k].texto}`}>{k ? "Abajo" : "Arriba"}</p>
                  {salto && <RuedaMod7 {...salto} tono={k} />}
                  <p className="font-mono text-sm text-gray-900 dark:text-white">{c}</p>
                </div>
              );
            })}
          </div>
          {hallazgo.cuentas.some((c) => c.includes("→")) && (
            <p className="mt-4 text-xs text-gray-600 dark:text-gray-400 text-center">
              Una mitad solo va de 0 a 6: si te pasas, suma o resta 7 hasta volver a ese rango.
            </p>
          )}
        </li>
      )}
    </ol>
  );
}
