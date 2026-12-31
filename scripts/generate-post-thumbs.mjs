// Genera miniaturas cuadradas (320×320, cover) de las portadas de posts.
// Origen:  src/assets/posts/*.{avif,webp,png,jpg,jpeg}
// Destino: public/images/optimized/posts/thumbs/<mismo-nombre>.avif
// Idempotente: salta las miniaturas existentes salvo que se pase --force.
// Uso: npm run thumbs [-- --force]
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "src/assets/posts");
const OUT_DIR = path.join(ROOT, "public/images/optimized/posts/thumbs");
const SIZE = 320;
const FORCE = process.argv.includes("--force");
const EXTS = new Set([".avif", ".webp", ".png", ".jpg", ".jpeg"]);

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs
  .readdirSync(SRC_DIR, { withFileTypes: true })
  .filter((d) => d.isFile() && EXTS.has(path.extname(d.name).toLowerCase()))
  .map((d) => d.name);

let made = 0, skipped = 0, failed = 0, inBytes = 0, outBytes = 0;

for (const name of files) {
  const src = path.join(SRC_DIR, name);
  const out = path.join(OUT_DIR, `${path.parse(name).name}.avif`);
  if (!FORCE && fs.existsSync(out)) {
    skipped++;
    continue;
  }
  try {
    await sharp(src)
      .resize(SIZE, SIZE, { fit: "cover", position: "centre" })
      .avif({ quality: 55, effort: 6 })
      .toFile(out);
    const a = fs.statSync(src).size;
    const b = fs.statSync(out).size;
    inBytes += a;
    outBytes += b;
    made++;
    console.log(`✓ ${name}  ${(a / 1024).toFixed(1)} KB → ${(b / 1024).toFixed(1)} KB`);
  } catch (err) {
    failed++;
    console.error(`✗ ${name}: ${err.message}`);
  }
}

console.log(
  `\nGeneradas: ${made} · Omitidas (ya existían): ${skipped} · Errores: ${failed}` +
    (made ? ` · ${(inBytes / 1024).toFixed(1)} KB → ${(outBytes / 1024).toFixed(1)} KB` : ""),
);
if (failed) process.exitCode = 1;
