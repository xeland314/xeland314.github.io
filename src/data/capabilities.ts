// Capacidades de ingeniería: única fuente para la portada (`tag`), /es/services, /llms.txt y WebMCP (`text`).
import type { Lang } from "./content";

interface Capabilities {
  title: string;
  subtitle: string;
  cta: string;
  items: { title: string; tag: string; text: string; stack: string[] }[];
}

export const CAPABILITIES: Record<Lang, Capabilities> = {
  es: {
    title: "Capacidades de Ingeniería",
    subtitle: "Arquitectura pragmática, automatización resiliente y soberanía de datos.",
    cta: "Discutir arquitectura →",
    items: [
      {
        title: "Sistemas Internos e Integración de APIs",
        tag: "APIs",
        text: "Diseño plataformas operativas a medida, inventarios con lectura de códigos (QR/barras) y puentes entre servicios (CRM, telefonía, ERPs) mediante APIs desacopladas. Entrego software con autenticación estricta, colas de procesamiento y baja huella de memoria listo para producción.",
        stack: ["Go", "Python", "PostgreSQL", "REST/Webhooks", "Binarios portables"],
      },
      {
        title: "Pipelines de Datos, OCR y Automatización",
        tag: "Automatización",
        text: "Sustituyo flujos manuales frágiles por pipelines deterministas de extracción, validación documental (OCR) y procesamiento masivo de eventos en tiempo real. Automatizo respaldos verificables, auditorías de sistemas y monitoreo continuo con alertas ante fallos críticos.",
        stack: ["Python", "Tesseract/RapidOCR", "Linux/PowerShell", "Cron/Systemd"],
      },
      {
        title: "Arquitectura Web de Alto Rendimiento y GEO",
        tag: "GEO",
        text: "Construyo sitios y aplicaciones web bilingües con carga instantánea (hasta 100/100 en PageSpeed Insights) diseñados tanto para conversión como para legibilidad por motores de IA. Implemento datos estructurados (Schema.org), llms.txt y protocolos agénticos (WebMCP) para posicionar tu marca en buscadores tradicionales y generativos.",
        stack: ["Astro", "TypeScript", "JSON-LD", "WebMCP", "SEO Técnico"],
      },
      {
        title: "Infraestructura Local-First y Soberanía de Datos",
        tag: "Self-hosted",
        text: "Despliego soluciones que operan dentro de tu propia red o servidores sin depender de servicios de terceros ni costos recurrentes por usuario. Implemento almacenamiento cifrado, bases de datos embebidas de alto rendimiento (SQLite WAL) y aislamiento de red para cumplir normativas de privacidad (LOPDP) con latencia mínima.",
        stack: ["SQLite WAL", "Linux", "Firewalls dinámicos", "Cifrado local"],
      },
    ],
  },
  en: {
    title: "Engineering Capabilities",
    subtitle: "Pragmatic architecture, resilient automation, and full data ownership.",
    cta: "Discuss architecture →",
    items: [
      {
        title: "Internal Systems & API Integration",
        tag: "APIs",
        text: "Architect custom operational platforms, barcode/QR asset tracking systems, and middleware bridges connecting CRMs, telephony, and legacy ERPs. Built with strict authentication, reliable background queues, and minimal runtime overhead for long-term maintainability.",
        stack: ["Go", "Python", "PostgreSQL", "REST/Webhooks", "Single-Binary"],
      },
      {
        title: "Data Pipelines, OCR & Operational Automation",
        tag: "Automation",
        text: "Replace brittle manual workflows with deterministic data ingestion, automated OCR document validation, and high-throughput event processing. Implement verifiable backup routines, zero-install endpoint auditing, and real-time critical alerting.",
        stack: ["Python", "Tesseract/RapidOCR", "Linux/PowerShell", "Systemd"],
      },
      {
        title: "High-Performance Web & AI-Ready Architecture (GEO)",
        tag: "GEO",
        text: "Build bilingual web platforms engineered for sub-second loads (up to 100/100 on PageSpeed Insights) and machine readability. Ship semantic Schema.org markup, llms.txt indexes, and WebMCP interfaces so both human users and AI search agents retrieve accurate business data.",
        stack: ["Astro", "TypeScript", "JSON-LD", "WebMCP", "Technical SEO"],
      },
      {
        title: "Local-First Infrastructure & Data Sovereignty",
        tag: "Self-hosted",
        text: "Deploy self-hosted, offline-capable systems that run entirely on your own hardware, eliminating vendor lock-in, per-seat SaaS fees, and external cloud exposure. Built with encrypted storage, SQLite WAL concurrency, and network-level isolation for strict privacy compliance.",
        stack: ["SQLite WAL", "Linux", "Dynamic Firewalls", "Local Encryption"],
      },
    ],
  },
};
