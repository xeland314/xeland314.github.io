// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { LineEditor, tokenize } from "./terminal.js";

const fakeTerm = (cols = 80) => ({ cols, output: "", write(s) { this.output += s; } });

function type(editor, data) {
  const actions = [];
  for (const key of tokenize(data)) {
    const a = editor.handleKey(key);
    if (a) actions.push(a);
  }
  return actions;
}

describe("tokenize", () => {
  it("separa secuencias de escape y caracteres UTF-16 completos", () => {
    expect(tokenize("a\x1b[Db\x1b[1;5C\x1bOH😀º")).toEqual(["a", "\x1b[D", "b", "\x1b[1;5C", "\x1bOH", "😀", "º"]);
  });

  it("convierte saltos de línea pegados en un solo Enter", () => {
    expect(tokenize("1\r\n2\n3\r")).toEqual(["1", "\r", "2", "\r", "3", "\r"]);
  });
});

describe("LineEditor", () => {
  const make = (history = []) => {
    const ed = new LineEditor(fakeTerm());
    ed.start("› ", history);
    return ed;
  };

  it("inserta, mueve el cursor y borra", () => {
    const ed = make();
    type(ed, "sin(30)\x1b[D\x1b[Dº");
    expect(ed.text).toBe("sin(3º0)");
    type(ed, "\x7f\x1b[3~");
    expect(ed.text).toBe("sin(3)");
    type(ed, "\x1b[H2*\x1b[F+1");
    expect(ed.text).toBe("2*sin(3)+1");
  });

  it("entrega la línea y la guarda en el historial", () => {
    const history = [];
    const ed = make(history);
    expect(type(ed, "rom(4500)\r")).toEqual([{ type: "submit", line: "rom(4500)" }]);
    expect(history).toEqual(["rom(4500)"]);
    expect(ed.active).toBe(false);
  });

  it("recorre el historial con ↑/↓ y conserva el borrador", () => {
    const ed = make(["1+1", "hex(255)"]);
    type(ed, "dra");
    type(ed, "\x1b[A");
    expect(ed.text).toBe("hex(255)");
    type(ed, "\x1b[A\x1b[A");
    expect(ed.text).toBe("1+1");
    type(ed, "\x1b[B\x1b[B");
    expect(ed.text).toBe("dra");
  });

  it("Ctrl-C cancela, Ctrl-D en línea vacía es EOF y Ctrl-U/K/W borran", () => {
    let ed = make();
    expect(type(ed, "abc\x03")).toEqual([{ type: "cancel" }]);
    ed = make();
    expect(type(ed, "\x04")).toEqual([{ type: "eof" }]);
    ed = make();
    type(ed, "x = 10 + y\x17");
    expect(ed.text).toBe("x = 10 + ");
    type(ed, "\x1b[D\x1b[D\x0b");
    expect(ed.text).toBe("x = 10 ");
    type(ed, "\x15");
    expect(ed.text).toBe("");
  });
});
