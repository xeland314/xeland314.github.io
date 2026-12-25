/** Clases compartidas por Dominós y El Intruso, en el estilo de las demás mini apps. */
export const TARJETA =
  "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-5 sm:p-8 shadow-sm";
export const PANEL =
  "bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-2xl";
export const TITULO = "text-xs font-bold tracking-widest uppercase text-rose-700 dark:text-rose-300";
export const ETIQUETA = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1";
export const CAMPO =
  "w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl py-2 px-3 text-sm text-gray-900 dark:text-white focus:outline-2 focus:outline-rose-500 focus:outline-offset-1";
const BOTON =
  "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-rose-500 focus-visible:outline-offset-2";
export const PRIMARIO = `${BOTON} bg-rose-600 hover:bg-rose-700 text-white`;
export const SECUNDARIO = `${BOTON} border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700`;
export const chip = (activo: boolean) =>
  `px-3.5 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-rose-500 focus-visible:outline-offset-2 ${
    activo
      ? "bg-rose-600 border-rose-600 text-white"
      : "bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-rose-500"
  }`;
