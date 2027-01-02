export interface ToolCard {
  href: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  badge: { es: string; en: string };
  gradient: string;
  icon: string;
  external?: boolean;
}

export const TOOLS: ToolCard[] = [
  {
    href: "/code-to-img/",
    title: { es: "Code to Image", en: "Code to Image" },
    description: {
      es: "Fragmentos en imágenes elegantes",
      en: "Snippets as elegant images",
    },
    badge: { es: "Tool", en: "Tool" },
    gradient: "from-indigo-500 to-blue-600",
    icon: `<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>`,
  },
  {
    href: "/cover-creator/",
    title: { es: "Cover Creator", en: "Cover Creator" },
    description: {
      es: "Diseña portadas para tus artículos",
      en: "Design covers for your articles",
    },
    badge: { es: "Nuevo", en: "New" },
    gradient: "from-orange-500 to-amber-600",
    icon: `<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>`,
  },
  {
    href: "/pixel-desk/",
    title: { es: "Pixel Desk", en: "Pixel Desk" },
    description: {
      es: "Gatos pixel-art que caminan por tu pantalla, en un solo .html sin three.js",
      en: "Pixel-art cats walking on your screen, one .html without three.js",
    },
    badge: { es: "Nuevo", en: "New" },
    gradient: "from-amber-500 to-orange-600",
    icon: `<path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7s4.72.23 6.5 2.23A9 9 0 0 1 12 5"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17z"/>`,
  },
  {
    href: "/code-to-video/",
    title: { es: "Code to Video", en: "Code to Video" },
    description: {
      es: "Animaciones de código para compartir",
      en: "Code animations to share",
    },
    badge: { es: "Beta", en: "Beta" },
    gradient: "from-purple-500 to-indigo-600",
    icon: `<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/>`,
  },
  {
    href: "/rotador-imagenes/",
    title: { es: "Rotador de Imágenes", en: "Image Rotator" },
    description: {
      es: "Gira imágenes con animación y trazado",
      en: "Rotate images with animated tracing",
    },
    badge: { es: "Imágenes", en: "Images" },
    gradient: "from-fuchsia-500 to-pink-600",
    icon: `<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>`,
  },
  {
    href: "/dominos/",
    title: { es: "Dominós", en: "Dominos" },
    description: {
      es: "Ejercicios con pistas, solver y estrategias",
      en: "Guided exercises, solver & strategies",
    },
    badge: { es: "Mini Wiki", en: "Mini Wiki" },
    gradient: "from-red-500 to-rose-600",
    icon: `<rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" x2="12" y1="3" y2="21"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="16" r="1"/>`,
  },
  {
    href: "/intruso/",
    title: { es: "El Intruso", en: "Odd One Out" },
    description: {
      es: "Halla el elemento que solo está en un grupo",
      en: "Find the character unique to one group",
    },
    badge: { es: "Lógica", en: "Logic" },
    gradient: "from-rose-500 to-pink-600",
    icon: `<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 7v5"/><path d="M11 15h.01"/>`,
  },
  {
    href: "/recortar-pdf/",
    title: { es: "Recortar PDF", en: "Crop PDF" },
    description: {
      es: "Borra, extrae y recorta páginas offline",
      en: "Delete, extract & crop pages offline",
    },
    badge: { es: "PDF", en: "PDF" },
    gradient: "from-emerald-500 to-teal-600",
    icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><polyline points="10 9 9 9 8 9"/>`,
  },
  {
    href: "/comprimir-pdf/",
    title: { es: "Comprimir PDF", en: "Compress PDF" },
    description: {
      es: "4 niveles + ZIP, vista hoja por hoja sin miniaturas",
      en: "4 levels + ZIP, page-by-page preview no thumbs",
    },
    badge: { es: "PDF", en: "PDF" },
    gradient: "from-violet-500 to-purple-600",
    icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15h6"/><path d="M12 12v6"/><path d="M12 12a3 3 0 0 0 3 3"/>`,
  },
  {
    href: "/marca-agua-pdf/",
    title: { es: "Marca de agua PDF", en: "Watermark PDF" },
    description: {
      es: "Logo en PDF/ZIP hoja por hoja, sin miniaturas",
      en: "Logo on PDF/ZIP page by page, no thumbs",
    },
    badge: { es: "PDF", en: "PDF" },
    gradient: "from-sky-500 to-blue-600",
    icon: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><circle cx="12" cy="14" r="3"/><path d="M12 11a3 3 0 0 0-3 3"/>`,
  },
  {
    href: "/remover-fondo/",
    title: { es: "Remover Fondo", en: "Remove BG" },
    description: {
      es: "Blanco/cuadriculado → PNG transparente sin re-escalar",
      en: "White/checker → transparent PNG keep resolution",
    },
    badge: { es: "Imagen", en: "Image" },
    gradient: "from-violet-500 to-indigo-600",
    icon: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/><circle cx="15" cy="13" r="2"/>`,
  },
  {
    href: "/mapa-de-calor/",
    title: { es: "Mapa de Calor RF", en: "RF Heat Map" },
    description: {
      es: "Predice el alcance de walkie talkies desde una base con desnivel",
      en: "Predict walkie-talkie reach from a base with terrain data",
    },
    badge: { es: "Nuevo", en: "New" },
    gradient: "from-rose-500 to-orange-600",
    icon: `<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/>`,
  },
  {
    href: "/mapa-personalizado/",
    title: { es: "Mapa Personalizado", en: "Custom Map" },
    description: {
      es: "Marca +10 puntos sin límite con íconos",
      en: "Pin 10+ places with custom icons",
    },
    badge: { es: "Nuevo", en: "New" },
    gradient: "from-emerald-500 to-cyan-600",
    icon: `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
  },
  {
    href: "https://xeland314.github.io/chat_analyzer_ui/",
    title: { es: "Chat Analyzer", en: "Chat Analyzer" },
    description: {
      es: "Analiza tus chats de WhatsApp localmente con IA.",
      en: "Analyze your WhatsApp chats locally with AI.",
    },
    badge: { es: "WhatsApp", en: "WhatsApp" },
    gradient: "from-green-500 to-emerald-600",
    icon: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
    external: true,
  },
];

const isPdf = (t: ToolCard) => t.badge.en === "PDF";
export const PDF_TOOLS = TOOLS.filter(isPdf);
export const OTHER_TOOLS = TOOLS.filter((t) => !isPdf(t));
