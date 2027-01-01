import type { APIRoute } from "astro";
import sharp from "sharp";
import { C, dataUri, pixelSvg } from "../../../utils/pixelSvg";

// Tarjetas del README de GitHub: /api/readme/<tarjeta>.svg y /api/readme/stack.svg

interface Card {
  name: string;
  text: string;
  tags: string;
  image: string;
  /** Zona de la imagen que se muestra, en proporción 396 × 150. */
  crop: { left: number; top: number; width: number; height: number };
  pixelated?: boolean;
}

const CARDS: Record<string, Card> = {
  catsplash: {
    name: "CATSPLASH",
    text: "Wi-Fi captive portal for Linux, tested with 100 simulated clients",
    tags: "GO · SQLITE · IPTABLES",
    image: "public/images/catsplash/admin_panel.jpg",
    crop: { left: 0, top: 50, width: 600, height: 232 },
  },
  "chat-analyzer": {
    name: "CHAT ANALYZER",
    text: "WhatsApp chat statistics, computed on your own device",
    tags: "FLUTTER · DART",
    image: "public/assets/chat_analyzer_logo_app.jpg",
    crop: { left: 124, top: 660, width: 1800, height: 696 },
  },
  "windows-diagnosis": {
    name: "WINDOWSDIAGNOSIS",
    text: "PC diagnostics and security reports, with nothing to install",
    tags: "POWERSHELL",
    image: "public/images/windowsdiagnosis_cover.jpg",
    crop: { left: 40, top: 285, width: 1000, height: 387 },
  },
  "pixel-desk": {
    name: "PIXEL-DESK",
    text: "My Linux desktop as a pixel-art room, cat included",
    tags: "GO · THREE.JS",
    image: "public/images/pixel-desk/escena.webp",
    crop: { left: 200, top: 400, width: 1552, height: 600 },
    pixelated: true,
  },
  // Publicaciones: el artículo del teléfono y dos guías visuales
  "zte-rom": {
    name: "MY CAT ON A PHONE",
    text: "Extracting and flashing a ZTE ROM from Linux to change its boot logo",
    tags: "ANDROID · IN SPANISH",
    image: "public/images/blog/zte-gato-arranque.webp",
    crop: { left: 0, top: 285, width: 477, height: 181 },
  },
  "linux-permissions": {
    name: "LINUX PERMISSIONS",
    text: "What chmod 755 means, bit by bit",
    tags: "VISUAL GUIDE · LINUX",
    image: "src/assets/posts/localhost_4321_en_posts_linux-permissions-cover.avif",
    crop: { left: 155, top: 715, width: 1850, height: 701 },
  },
  dmarc: {
    name: "DMARC RECORD",
    text: "How a domain says what to do with fake email",
    tags: "VISUAL GUIDE · EMAIL",
    image: "src/assets/posts/localhost_4321_en_posts_dmarc-record-anatomy-cover.avif",
    crop: { left: 60, top: 120, width: 2000, height: 758 },
  },
};

// Por prioridad, no todas: la lista completa está en la portada.
const STACK: [title: string, techs: [name: string, file: string][]][] = [
  ["BACKEND", [["Python", "python.svg"], ["Go", "go.svg"], ["PostgreSQL", "postgres.svg"], ["SQLite", "sqlite.svg"]]],
  ["FRONTEND", [["TypeScript", "ts.svg"], ["Astro", "astro.svg"], ["React", "react.svg"], ["Tailwind", "tailwind.svg"]]],
  ["SYSTEMS", [["Linux", "linux.svg"], ["Docker", "docker.svg"], ["Bash", "bash.svg"], ["PowerShell", "powershell.svg"]]],
  ["MOBILE", [["Flutter", "flutter.svg"], ["Dart", "dart.svg"]]],
];

const GRID = `background-color: ${C.bg}; background-image: linear-gradient(to right, ${C.grid} 1px, transparent 1px), linear-gradient(to bottom, ${C.grid} 1px, transparent 1px); background-size: 24px 24px;`;

export const getStaticPaths = () => [...Object.keys(CARDS), "stack"].map((card) => ({ params: { card } }));

async function projectCard({ name, text, tags, image, crop, pixelated }: Card) {
  const shot = sharp(image).extract(crop).resize(792, 300, { kernel: pixelated ? "nearest" : "lanczos3" });
  const src = pixelated
    ? dataUri("png", await shot.png({ palette: true }).toBuffer())
    : dataUri("jpeg", await shot.jpeg({ quality: 82 }).toBuffer());
  const dot = (color: string) => `<span style="display: flex; width: 8px; height: 8px; margin-right: 5px; background-color: ${color};"></span>`;
  return pixelSvg(
    `<div style="display: flex; position: relative; width: 100%; height: 100%; background-color: ${C.frameDark}; border-bottom: 4px solid ${C.orange};"><div style="display: flex; flex-direction: column; position: absolute; left: 2px; top: 2px; width: 396px; height: 280px; color: ${C.cream}; ${GRID}">
      <div style="display: flex; align-items: center; height: 22px; padding: 0 8px; background-color: ${C.bar};">
        ${dot("#e5484d")}${dot("#f2c14e")}${dot(C.ok)}
      </div>
      <img src="${src}" width="396" height="150" />
      <div style="display: flex; flex-direction: column; padding: 14px 14px 0;">
        <span style="font-family: 'Press Start 2P'; font-size: 14px; line-height: 18px;">${name}</span>
        <span style="margin-top: 8px; height: 40px; font-family: 'VT323'; font-size: 20px; line-height: 20px; color: ${C.cream};">${text}</span>
        <span style="margin-top: 8px; font-family: 'Silkscreen'; font-size: 11px; letter-spacing: 1px; color: ${C.orange};">${tags}</span>
      </div>
    </div></div>`,
    400,
    286,
  );
}

async function stackCard() {
  const groups = await Promise.all(
    STACK.map(async ([title, techs]) => {
      const cells = await Promise.all(
        techs.map(async ([name, file]) => {
          const png = await sharp(`public/icons/${file}`, { density: 300 })
            .resize(64, 64, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toBuffer();
          return `<div style="display: flex; flex-direction: column; align-items: center; width: 88px;">
            <div style="display: flex; padding: 6px; background-color: ${C.cream}; border-bottom: 3px solid ${C.orange};"><img src="${dataUri("png", png)}" width="32" height="32" /></div>
            <span style="margin-top: 6px; font-family: 'VT323'; font-size: 18px; line-height: 18px; color: ${C.cream};">${name}</span>
          </div>`;
        }),
      );
      return `<div style="display: flex; flex-direction: column; width: 376px; height: 106px; margin: 14px 0 0 24px;">
        <span style="margin: 0 0 10px 20px; font-family: 'Silkscreen'; font-size: 13px; letter-spacing: 1px; color: ${C.orange};">${title}</span>
        <div style="display: flex;">${cells.join("")}</div>
      </div>`;
    }),
  );
  return pixelSvg(
    `<div style="display: flex; flex-wrap: wrap; width: 100%; height: 100%; border-bottom: 4px solid ${C.orange}; ${GRID}">${groups.join("")}</div>`,
    800,
    252,
  );
}

export const GET: APIRoute = ({ params }) => (params.card === "stack" ? stackCard() : projectCard(CARDS[params.card!]));
