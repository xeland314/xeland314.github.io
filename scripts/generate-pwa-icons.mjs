// Genera los iconos del portafolio instalable (public/assets/images/pwa/) desde el sprite.
// Cada píxel del sprite ocupa un número entero de píxeles del PNG: sin bordes borrosos.
// Uso: node scripts/generate-pwa-icons.mjs   (Node >= 22.18: importa .ts sin compilar)
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { SPRITE_BG, SPRITE_H, SPRITE_W, spritePaths } from "../src/data/logo-sprite.ts";

const out = join(dirname(fileURLToPath(import.meta.url)), "../public/assets/images/pwa");

// px = píxeles del PNG por píxel del sprite. En los maskable el gato entero cabe en el
// círculo seguro (80% central), así ningún lanzador le corta la cola ni la laptop.
const ICONS = [
  { file: "icon-192.png", size: 192, px: 3 },
  { file: "icon-512.png", size: 512, px: 8 },
  { file: "icon-1024.png", size: 1024, px: 16 },
  { file: "icon-maskable-192.png", size: 192, px: 2 },
  { file: "icon-maskable-512.png", size: 512, px: 6 },
  { file: "icon-maskable-1024.png", size: 1024, px: 12 },
];

await mkdir(out, { recursive: true });

// Logo de la cabecera: el gato sin fondo ni sombra, para que combine en claro y oscuro
const logo = spritePaths((x, y, color) => color !== "s" || y < 30);
await writeFile(
  join(out, "../logo-cat.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SPRITE_W} ${SPRITE_H}" shape-rendering="crispEdges">${logo}</svg>\n`,
);

for (const { file, size, px } of ICONS) {
  const x = (size - SPRITE_W * px) / 2;
  const y = (size - SPRITE_H * px) / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges">
  <rect width="${size}" height="${size}" fill="${SPRITE_BG}"/>
  <g transform="translate(${x} ${y}) scale(${px})">${spritePaths()}</g>
</svg>`;
  await sharp(Buffer.from(svg)).png({ palette: true }).toFile(join(out, file));
  console.log(`✓ ${file}`);
}
