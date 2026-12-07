/**
 * Terminal del portafolio: una mini shell en xterm.js que ejecuta programas
 * WASI (la calculadora y zigfetch) en un Worker.
 *
 * El programa WASM ve un stdin que no es una terminal, así que la edición de
 * línea (flechas, historial, Inicio/Fin, pegar...) se hace aquí, en JS, y al
 * pulsar Enter se le entrega la línea completa, en UTF-8, a través de un
 * SharedArrayBuffer (ver public/scripts/wasi_worker.js para el protocolo).
 */

const REPO_URL = "https://github.com/xeland314/Analizador-lexico";
const STDIN_HEADER = 8; // Int32 estado + Int32 longitud
const STDIN_CAPACITY = 64 * 1024;
const HISTORY_LIMIT = 200;

const SHELL_PROMPT = "\x1b[1;34mvisitor@portfolio\x1b[0m:\x1b[1;32m~\x1b[0m$ ";
const CALC_PROMPT = "\x1b[1;36m›\x1b[0m ";

const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};

/** Hipervínculo OSC 8 (clicable en xterm.js). */
const link = (url, text = url) => `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`;

/** Ancho visible (en celdas) de un texto con secuencias ANSI. */
const visibleLength = (s) =>
  Array.from(s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\x1b\]8;;[^\x07]*\x07/g, "")).length;

/**
 * Divide la entrada de xterm en "teclas": secuencias de escape completas o un
 * único carácter (code point: la ñ, la º o un emoji no se parten).
 */
export function tokenize(data) {
  const out = [];
  let i = 0;
  while (i < data.length) {
    const c = data[i];
    if (c === "\x1b" && i + 1 < data.length) {
      const n = data[i + 1];
      if (n === "[") {
        let j = i + 2;
        while (j < data.length && /[0-9;?]/.test(data[j])) j++;
        out.push(data.slice(i, j + 1));
        i = j + 1;
      } else if (n === "O") {
        out.push(data.slice(i, i + 3));
        i += 3;
      } else {
        out.push(data.slice(i, i + 2));
        i += 2;
      }
    } else if (c === "\n" && data[i - 1] === "\r") {
      i++; // "\r\n" pegado: un solo Enter
    } else {
      const ch = String.fromCodePoint(data.codePointAt(i));
      out.push(ch === "\n" ? "\r" : ch);
      i += ch.length;
    }
  }
  return out;
}

function loadHistory(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(-HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

function saveHistory(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(-HISTORY_LIMIT)));
  } catch {
    /* modo privado o cuota llena: el historial queda solo en memoria */
  }
}

const WORD_SEPARATOR = /[\s()[\]{},;+\-*/^=<>!&|?:]/;

/** Editor de línea estilo readline sobre xterm. */
export class LineEditor {
  constructor(term) {
    this.term = term;
    this.active = false;
    this.prompt = "";
    this.chars = [];
    this.cursor = 0;
    this.history = [];
    this.histPos = 0;
    this.draft = [];
    this.shownPos = 0; // celdas desde el inicio del prompt hasta el cursor mostrado
    this.complete = null;
  }

  start(prompt, history, { complete = null } = {}) {
    this.prompt = prompt;
    this.history = history;
    this.histPos = history.length;
    this.draft = [];
    this.chars = [];
    this.cursor = 0;
    this.complete = complete;
    this.active = true;
    this.term.write("\r" + prompt);
    this.shownPos = visibleLength(prompt);
  }

  get text() {
    return this.chars.join("");
  }

  /** Redibuja prompt + línea (que puede ocupar varias filas) y coloca el cursor. */
  render() {
    const cols = Math.max(1, this.term.cols);
    const pw = visibleLength(this.prompt);
    const up = Math.floor(this.shownPos / cols);
    let out = "\r" + (up > 0 ? `\x1b[${up}A` : "") + "\x1b[J" + this.prompt + this.text;
    const end = pw + this.chars.length;
    if (end > 0 && end % cols === 0) out += "\r\n"; // salir del "wrap pendiente"
    const target = pw + this.cursor;
    const back = Math.floor(end / cols) - Math.floor(target / cols);
    if (back > 0) out += `\x1b[${back}A`;
    out += "\r" + (target % cols ? `\x1b[${target % cols}C` : "");
    this.term.write(out);
    this.shownPos = target;
  }

  /** Deja el cursor tras el final de la línea, escribe `suffix` y pasa a la siguiente. */
  finish(suffix = "") {
    this.active = false;
    if (this.cursor !== this.chars.length) {
      this.cursor = this.chars.length;
      this.render();
    }
    const end = visibleLength(this.prompt) + this.chars.length;
    const wrapped = end > 0 && end % Math.max(1, this.term.cols) === 0;
    this.term.write(suffix + (wrapped && !suffix ? "" : "\r\n"));
  }

  setLine(chars) {
    this.chars = chars;
    this.cursor = chars.length;
    this.render();
  }

  wordLeft() {
    let i = this.cursor;
    while (i > 0 && /\s/.test(this.chars[i - 1])) i--;
    if (i > 0 && WORD_SEPARATOR.test(this.chars[i - 1])) return i - 1;
    while (i > 0 && !WORD_SEPARATOR.test(this.chars[i - 1])) i--;
    return i;
  }

  wordRight() {
    let i = this.cursor;
    const n = this.chars.length;
    while (i < n && /\s/.test(this.chars[i])) i++;
    if (i < n && WORD_SEPARATOR.test(this.chars[i])) return i + 1;
    while (i < n && !WORD_SEPARATOR.test(this.chars[i])) i++;
    return i;
  }

  kill(from, to) {
    from = Math.max(0, from);
    to = Math.min(this.chars.length, to);
    if (from >= to) return;
    this.chars.splice(from, to - from);
    this.cursor = from;
    this.render();
  }

  move(pos) {
    pos = Math.max(0, Math.min(this.chars.length, pos));
    if (pos === this.cursor) return;
    this.cursor = pos;
    this.render();
  }

  historyPrev() {
    if (this.histPos === 0) return;
    if (this.histPos === this.history.length) this.draft = this.chars.slice();
    this.histPos--;
    this.setLine(Array.from(this.history[this.histPos]));
  }

  historyNext() {
    if (this.histPos >= this.history.length) return;
    this.histPos++;
    this.setLine(
      this.histPos === this.history.length ? this.draft.slice() : Array.from(this.history[this.histPos]),
    );
  }

  insert(text) {
    const add = Array.from(text);
    this.chars.splice(this.cursor, 0, ...add);
    this.cursor += add.length;
    const atEnd = this.cursor === this.chars.length;
    if (atEnd && visibleLength(this.prompt) + this.chars.length < this.term.cols) {
      this.term.write(text); // caso común: escribir al final sin redibujar
      this.shownPos += add.length;
    } else {
      this.render();
    }
  }

  /**
   * Procesa una tecla. Devuelve null o una acción para el llamador:
   * {type: "submit", line} | {type: "cancel"} | {type: "eof"}
   */
  handleKey(key) {
    const csi = /^\x1b\[([0-9;]*)([A-Za-z~])$/.exec(key);
    if (csi) {
      const [, params, final] = csi;
      const byWord = params.includes(";"); // Ctrl/Alt + flecha: "1;5D"
      switch (final) {
        case "A": this.historyPrev(); break;
        case "B": this.historyNext(); break;
        case "C": this.move(byWord ? this.wordRight() : this.cursor + 1); break;
        case "D": this.move(byWord ? this.wordLeft() : this.cursor - 1); break;
        case "H": this.move(0); break;
        case "F": this.move(this.chars.length); break;
        case "~":
          if (params === "1" || params === "7") this.move(0);
          else if (params === "4" || params === "8") this.move(this.chars.length);
          else if (params === "3") this.kill(this.cursor, this.cursor + 1);
          break;
      }
      return null;
    }
    if (key.length === 3 && key.startsWith("\x1bO")) return this.handleKey("\x1b[" + key[2]);
    if (key === "\x1bb") return this.move(this.wordLeft()), null; // Alt-B
    if (key === "\x1bf") return this.move(this.wordRight()), null; // Alt-F
    if (key === "\x1b\x7f") return this.kill(this.wordLeft(), this.cursor), null; // Alt-Retroceso
    if (key.startsWith("\x1b")) return null;

    switch (key) {
      case "\r": {
        const line = this.text;
        this.finish();
        if (line.trim() && this.history[this.history.length - 1] !== line) this.history.push(line);
        if (this.history.length > HISTORY_LIMIT) this.history.splice(0, this.history.length - HISTORY_LIMIT);
        return { type: "submit", line };
      }
      case "\x7f":
      case "\b": this.kill(this.cursor - 1, this.cursor); return null;
      case "\x01": this.move(0); return null; // Ctrl-A
      case "\x05": this.move(this.chars.length); return null; // Ctrl-E
      case "\x02": this.move(this.cursor - 1); return null; // Ctrl-B
      case "\x06": this.move(this.cursor + 1); return null; // Ctrl-F
      case "\x10": this.historyPrev(); return null; // Ctrl-P
      case "\x0e": this.historyNext(); return null; // Ctrl-N
      case "\x0b": this.kill(this.cursor, this.chars.length); return null; // Ctrl-K
      case "\x15": this.kill(0, this.cursor); return null; // Ctrl-U
      case "\x17": this.kill(this.wordLeft(), this.cursor); return null; // Ctrl-W
      case "\x0c": // Ctrl-L
        this.term.write("\x1b[H\x1b[2J\x1b[3J");
        this.shownPos = 0;
        this.render();
        return null;
      case "\x03": // Ctrl-C
        this.finish("^C");
        return { type: "cancel" };
      case "\x04": // Ctrl-D
        if (this.chars.length === 0) {
          this.finish();
          return { type: "eof" };
        }
        this.kill(this.cursor, this.cursor + 1);
        return null;
      case "\t": {
        const add = this.complete?.(this.text.slice(0, this.cursor));
        if (add) this.insert(add);
        return null;
      }
    }
    if (key.codePointAt(0) < 0x20) return null; // otros controles
    this.insert(key);
    return null;
  }
}

function detectGPU() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return "unknown";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return "WebGL (info blocked)";
    return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  } catch {
    return "unknown";
  }
}

/** Memoria JS usada por la pestaña en MB (performance.memory, solo Chromium); 0 si no está disponible. */
function detectTabMemoryMB() {
  const mem = performance.memory;
  if (!mem || !mem.usedJSHeapSize) return 0;
  return Math.max(1, Math.round(mem.usedJSHeapSize / 1024 / 1024));
}

let session = null; // { dispose }

async function setupTerminal() {
  session?.dispose();
  session = null;
  const container = document.getElementById("terminal-container");
  if (!container) return;

  if (typeof SharedArrayBuffer === "undefined" || !self.crossOriginIsolated) {
    // /sw.js (o coi-serviceworker en dev) recarga la página una vez para activar el aislamiento;
    // si aun así no hay SharedArrayBuffer, el navegador no lo permite.
    container.innerHTML = `
      <div class="p-4 text-red-400 font-mono text-sm">
        Este navegador no permite <code>SharedArrayBuffer</code> en esta página,
        necesario para leer la entrada de los programas WebAssembly.<br />
        Recarga la página o usa un navegador reciente (Chrome, Firefox, Edge, Safari 15.2+).
      </div>`;
    return;
  }

  const { Terminal } = await import("@xterm/xterm");
  if (!container.isConnected) return; // se navegó a otra página mientras tanto

  /** Programas WASM disponibles. */
  const programs = {};
  if (container.dataset.wasmUrl) {
    programs.calculadora = {
      url: container.dataset.wasmUrl,
      prompt: CALC_PROMPT,
      historyKey: "terminal-history-calculadora",
      description: "Calculadora con Flex + Bison + Zig (11 bases, romanos, funciones)",
      banner:
        `${C.dim}Escribe ${C.reset}${C.yellow}help${C.reset}${C.dim} para ver la ayuda · ` +
        `${C.reset}${C.yellow}exit${C.reset}${C.dim} o Ctrl-D para volver · ↑/↓ historial${C.reset}\r\n`,
    };
  }
  if (container.dataset.fastfetchWasmUrl) {
    programs.zigfetch = {
      url: container.dataset.fastfetchWasmUrl,
      prompt: "",
      description: "Información del navegador al estilo fastfetch (Zig → WASM)",
    };
  }
  const aliases = { calc: "calculadora", calculator: "calculadora", fetch: "zigfetch", fastfetch: "zigfetch" };

  const term = new Terminal({
    cursorBlink: true,
    convertEol: true,
    fontFamily: 'ui-monospace, Menlo, Monaco, Consolas, "Courier New", monospace',
    fontSize: 14,
    scrollback: 5000,
    // Tokyo Night
    theme: {
      background: "#1a1b26",
      foreground: "#c0caf5",
      cursor: "#c0caf5",
      selectionBackground: "#33467c",
      black: "#15161e",
      red: "#f7768e",
      green: "#9ece6a",
      yellow: "#e0af68",
      blue: "#7aa2f7",
      magenta: "#bb9af7",
      cyan: "#7dcfff",
      white: "#a9b1d6",
      brightBlack: "#565f89",
      brightRed: "#f7768e",
      brightGreen: "#9ece6a",
      brightYellow: "#e0af68",
      brightBlue: "#7aa2f7",
      brightMagenta: "#bb9af7",
      brightCyan: "#7dcfff",
      brightWhite: "#c0caf5",
    },
    linkHandler: {
      activate: (_event, uri) => {
        if (/^https?:\/\//.test(uri)) window.open(uri, "_blank", "noopener,noreferrer");
      },
    },
  });
  term.open(container);

  // --- tamaño -------------------------------------------------------------
  // Se calcula el tamaño de celda real a partir de lo que xterm ya dibujó.
  const fit = () => {
    const screenEl = container.querySelector(".xterm-screen");
    if (!screenEl || !term.cols || !term.rows) return;
    const rect = screenEl.getBoundingClientRect();
    const cellW = rect.width / term.cols;
    const cellH = rect.height / term.rows;
    if (!cellW || !cellH) return;
    const style = getComputedStyle(container);
    const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const scrollbar = 16; // la barra de xterm se superpone al contenido
    const cols = Math.max(20, Math.floor((container.clientWidth - padX - scrollbar) / cellW));
    const rows = Math.max(6, Math.floor((container.clientHeight - padY) / cellH));
    if (cols !== term.cols || rows !== term.rows) term.resize(cols, rows);
  };
  let fitFrame = 0;
  const scheduleFit = () => {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(fit);
  };
  const resizeObserver = new ResizeObserver(scheduleFit);
  resizeObserver.observe(container);
  fit();
  document.fonts?.ready.then(scheduleFit);

  // --- estado -------------------------------------------------------------
  const editor = new LineEditor(term);
  const shellHistory = loadHistory("terminal-history-shell");
  const inputQueue = []; // teclas pendientes (escritas o pegadas por adelantado)
  let proc = null; // programa WASM en ejecución
  let atLineStart = true;

  const write = (s) => {
    if (!s) return;
    term.write(s);
    atLineStart = s.endsWith("\n");
  };

  const shellNames = () => ["help", "clear", "repo", ...Object.keys(programs)];

  function completeCommand(prefix) {
    if (/\s/.test(prefix)) return "";
    const matches = shellNames().filter((n) => n.startsWith(prefix));
    if (matches.length === 1) return matches[0].slice(prefix.length) + " ";
    if (matches.length > 1) {
      let common = matches[0];
      for (const m of matches) while (!m.startsWith(common)) common = common.slice(0, -1);
      if (common.length > prefix.length) return common.slice(prefix.length);
      // Sin avance: lista las opciones y vuelve a mostrar la línea.
      const { chars, cursor } = editor;
      editor.finish();
      term.write(matches.join("  ") + "\r\n");
      editor.start(SHELL_PROMPT, shellHistory, { complete: completeCommand });
      editor.chars = chars;
      editor.cursor = cursor;
      editor.render();
    }
    return "";
  }

  const showShellPrompt = () => {
    if (!atLineStart) term.write("\r\n");
    atLineStart = true;
    editor.start(SHELL_PROMPT, shellHistory, { complete: completeCommand });
    pump();
  };

  function printWelcome() {
    const examples = [
      "2 + 3 * 4", "rom(4500)", "hex(255)",
      "f(x) => x^2", "f(12)", "sin(30º)",
      'b"1011" + h"FF"', "convertir(42)", "tabla_de_valores",
      "deriv(sin, 0)", "plot(sin, -3, 3)", "sum(f, 1, 10)",
    ];
    // Tantas columnas como quepan (en móvil, una o dos).
    const perRow = Math.max(1, Math.min(3, Math.floor((term.cols - 2) / 17)));
    let grid = "";
    for (let i = 0; i < examples.length; i += perRow) {
      const row = examples.slice(i, i + perRow).map((s) => `${C.yellow}${s.padEnd(17)}${C.reset}`);
      grid += `  ${row.join("")}\r\n`;
    }
    term.write(
      `${C.bold}${C.green}Terminal WASM${C.reset} ${C.dim}· portafolio de xeland314${C.reset}\r\n\r\n` +
        `Escribe ${C.bold}${C.cyan}calculadora${C.reset} para abrir la calculadora de expresiones\r\n` +
        `(Flex + Bison + Zig compilados a WebAssembly). Prueba dentro:\r\n\r\n` +
        grid +
        `\r\n` +
        `${C.dim}Código fuente:${C.reset} ${C.cyan}${link(REPO_URL)}${C.reset}\r\n` +
        `${C.dim}Escribe ${C.reset}help${C.dim} para ver los comandos (Tab completa).${C.reset}\r\n`,
    );
  }

  function runShellCommand(line) {
    const [rawCmd = "", ...args] = line.trim().split(/\s+/);
    const cmd = aliases[rawCmd] || rawCmd;
    if (!cmd) return showShellPrompt();

    if (cmd === "help" || cmd === "ayuda") {
      term.write(`${C.bold}Comandos disponibles:${C.reset}\r\n`);
      const row = (name, desc) => term.write(`  ${C.cyan}${name.padEnd(13)}${C.reset}${desc}\r\n`);
      for (const [name, p] of Object.entries(programs)) row(name, p.description);
      row("repo", "Enlace al código fuente de la calculadora");
      row("clear", "Limpia la pantalla (también Ctrl-L)");
      row("help", "Muestra esta ayuda");
      term.write(
        `\r\n${C.dim}Teclado: ←/→ mover · ↑/↓ historial · Inicio/Fin · Ctrl-A/E · Ctrl-U/K/W borrar\r\n` +
          `Ctrl-C cancela la línea o detiene el programa · Ctrl-D termina la entrada · Tab completa${C.reset}\r\n`,
      );
    } else if (cmd === "clear" || cmd === "cls") {
      term.write("\x1b[H\x1b[2J\x1b[3J");
    } else if (cmd === "repo" || cmd === "github" || cmd === "source") {
      term.write(`${C.cyan}${link(REPO_URL)}${C.reset}\r\n`);
    } else if (cmd === "exit" || cmd === "logout") {
      term.write(`${C.dim}Ya estás en la shell principal; cierra la pestaña para salir.${C.reset}\r\n`);
    } else if (programs[cmd]) {
      if (args.length) term.write(`${C.dim}(${cmd} no recibe argumentos; se ignoran)${C.reset}\r\n`);
      return startProgram(cmd);
    } else {
      term.write(`${C.red}comando no encontrado:${C.reset} ${rawCmd}  ${C.dim}(prueba con help)${C.reset}\r\n`);
    }
    atLineStart = true;
    showShellPrompt();
  }

  // --- programas WASM -----------------------------------------------------
  function startProgram(name) {
    const program = programs[name];
    const sab = new SharedArrayBuffer(STDIN_HEADER + STDIN_CAPACITY);
    const worker = new Worker("/scripts/wasi_worker.js");
    proc = {
      name,
      program,
      worker,
      ctrl: new Int32Array(sab, 0, 2),
      data: new Uint8Array(sab, STDIN_HEADER),
      history: program.historyKey ? loadHistory(program.historyKey) : [],
      leftover: null, // resto de una línea más larga que el búfer compartido
    };
    if (program.banner) write(program.banner);

    worker.onmessage = (e) => {
      if (!proc || proc.worker !== worker) return;
      const { type, data, code } = e.data;
      if (type === "output") {
        write(data);
      } else if (type === "stdin") {
        if (proc.leftover) return sendStdin(proc.leftover);
        if (!atLineStart) write("\r\n");
        atLineStart = true;
        editor.start(program.prompt, proc.history);
        pump();
      } else if (type === "exit") {
        endProgram(code ? `${C.red}El proceso terminó con código ${code}${C.reset}\r\n` : "");
      }
    };
    worker.onerror = (err) => {
      if (!proc || proc.worker !== worker) return;
      err.preventDefault?.();
      endProgram(`${C.red}Error del worker: ${err.message || "desconocido"}${C.reset}\r\n`);
    };
    worker.postMessage({
      wasmUrl: program.url,
      sab,
      resolution: `${screen.width}x${screen.height}`,
      cpuCores: navigator.hardwareConcurrency || 0,
      gpuRenderer: detectGPU(),
      tabMemoryMB: detectTabMemoryMB(),
    });
  }

  function sendStdin(bytes) {
    const chunk = bytes.subarray(0, STDIN_CAPACITY);
    proc.leftover = bytes.length > STDIN_CAPACITY ? bytes.slice(STDIN_CAPACITY) : null;
    proc.data.set(chunk);
    Atomics.store(proc.ctrl, 1, chunk.length);
    Atomics.store(proc.ctrl, 0, 1);
    Atomics.notify(proc.ctrl, 0);
  }

  function sendEof() {
    Atomics.store(proc.ctrl, 0, 2);
    Atomics.notify(proc.ctrl, 0);
  }

  function endProgram(message = "") {
    if (!proc) return;
    proc.worker.terminate();
    if (proc.program.historyKey) saveHistory(proc.program.historyKey, proc.history);
    proc = null;
    editor.active = false;
    term.write(C.reset);
    if (!atLineStart) write("\r\n");
    write(message);
    showShellPrompt();
  }

  // --- entrada ------------------------------------------------------------
  function pump() {
    while (editor.active && inputQueue.length) {
      const action = editor.handleKey(inputQueue.shift());
      if (action) onEditorAction(action);
    }
  }

  function onEditorAction(action) {
    atLineStart = true;
    if (!proc) {
      if (action.type === "submit") {
        saveHistory("terminal-history-shell", shellHistory);
        runShellCommand(action.line);
      } else {
        showShellPrompt();
      }
      return;
    }
    if (action.type === "submit") {
      if (proc.program.historyKey) saveHistory(proc.program.historyKey, proc.history);
      sendStdin(new TextEncoder().encode(action.line + "\n"));
    } else if (action.type === "eof") {
      sendEof();
    } else if (action.type === "cancel") {
      // Como en la versión nativa: Ctrl-C solo descarta la línea.
      editor.start(proc.program.prompt, proc.history);
    }
  }

  const dataListener = term.onData((data) => {
    const keys = tokenize(data);
    // Ctrl-C mientras el programa calcula (no espera entrada): se detiene.
    if (proc && !editor.active && keys.includes("\x03")) {
      inputQueue.length = 0;
      write("^C\r\n");
      endProgram(`${C.dim}Programa detenido.${C.reset}\r\n`);
      return;
    }
    inputQueue.push(...keys);
    pump();
  });

  // Ejemplos clicables de la página: abren la calculadora si hace falta.
  const onExampleClick = (e) => {
    const btn = e.target.closest?.("[data-terminal-input]");
    if (!btn) return;
    e.preventDefault();
    if (proc && proc.name !== "calculadora") return;
    if (!proc) inputQueue.push(...tokenize("\x15calculadora\r"));
    inputQueue.push(...tokenize("\x15" + btn.dataset.terminalInput + "\r"));
    pump();
    term.focus();
  };
  document.addEventListener("click", onExampleClick);

  printWelcome();
  showShellPrompt();
  term.focus();

  session = {
    dispose() {
      document.removeEventListener("click", onExampleClick);
      resizeObserver.disconnect();
      cancelAnimationFrame(fitFrame);
      dataListener.dispose();
      if (proc) {
        proc.worker.terminate();
        if (proc.program.historyKey) saveHistory(proc.program.historyKey, proc.history);
        proc = null;
      }
      term.dispose();
    },
  };
}

document.addEventListener("astro:page-load", setupTerminal);
document.addEventListener("astro:before-swap", () => {
  session?.dispose();
  session = null;
});
