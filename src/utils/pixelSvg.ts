// Estética de pixel-desk para los SVG del README de GitHub y de LinkedIn.
import satori from "satori";
import { html } from "satori-html";
import fs from "node:fs";
import path from "node:path";

export const C = {
  bg: "#0b0b0b",
  grid: "#1a1a1a",
  orange: "#f1a449",
  cream: "#f9e6c6",
  sage: "#9c9e8f",
  ok: "#7cfb4c",
  floor: "#141414",
  frame: "#6b6b6b",
  frameDark: "#4a4a4a",
  bar: "#1e1e1e",
};

const font = (name: string, file: string) => ({
  name,
  data: fs.readFileSync(path.resolve("public/fonts/pixel", file)),
  weight: 400 as const,
  style: "normal" as const,
});

/** Convierte el HTML a SVG (texto en trazados) y lo devuelve como respuesta. */
export async function pixelSvg(markup: string, width: number, height: number): Promise<Response> {
  const svg = await satori(html(markup) as Parameters<typeof satori>[0], {
    width,
    height,
    fonts: [
      font("Press Start 2P", "PressStart2P-Regular.ttf"),
      font("Silkscreen", "Silkscreen-Regular.ttf"),
      font("VT323", "VT323-Regular.ttf"),
    ],
  });
  const body = Buffer.from(svg);
  return new Response(body, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Length": body.length.toString(),
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}

export const dataUri = (type: string, data: Buffer) => `data:image/${type};base64,${data.toString("base64")}`;
