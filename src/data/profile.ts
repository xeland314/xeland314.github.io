// Perfil profesional: única fuente para la portada, /llms.txt, WebMCP y los metadatos del inicio.
import type { Lang } from "./content";

interface Profile {
  eyebrow: string;
  headline: string;
  /** No sale en la portada: va en /llms.txt, WebMCP y la página de servicios. */
  summary: string;
  seoTitle: string;
  seoDescription: string;
  about: {
    title: string;
    statement: string;
    intro: string;
    pillarsIntro: string;
    pillars: { title: string; text: string }[];
    closing: string;
    /** Lo único de esta sección que sale en la portada; el resto va en /llms.txt. */
    facts: [label: string, value: string][];
  };
}

export const PROFILE: Record<Lang, Profile> = {
  es: {
    eyebrow: "Backend · Sistemas Local-First · Infraestructura & IA",
    headline: "Diseño sistemas backend, automatización operativa y software offline-first que funcionan sin fricción ni dependencias innecesarias.",
    summary: "Más de 3 años construyendo APIs de alta disponibilidad, pipelines de OCR, telemetría para unos 200 dispositivos GPS y herramientas compiladas en un solo binario (Go, Python, Rust, C).",
    seoTitle: "Christopher Villamarín - Desarrollador Backend | Local-First, Infraestructura e IA",
    seoDescription: "Desarrollador backend e infraestructura en Quito, Ecuador. APIs, pipelines de OCR y telemetría, automatización Linux y software offline-first en Go, Python, Rust y C.",
    about: {
      title: "Acerca de mí",
      statement: "Ingeniería de software pragmática: menos capas, control total de los datos y resultados medibles.",
      intro: "Soy desarrollador backend e infraestructura en Quito, Ecuador (UTC-5), especializado en resolver problemas operativos donde la latencia, la privacidad o la estabilidad importan más que las modas tecnológicas. Mi filosofía es directa: un binario portable, cero dependencias innecesarias y control local de la información.",
      pillarsIntro: "En producción, mi trabajo abarca tres frentes:",
      pillars: [
        {
          title: "Sistemas críticos y procesamiento de datos",
          text: "He construido telemetría para unos 200 dispositivos GPS, con consulta de alarmas cada 30 s y avisos por WhatsApp, sistemas de validación documental con OCR (Tesseract, RapidOCR) y backends con almacenamiento cifrado.",
        },
        {
          title: "Automatización, redes y operaciones Linux",
          text: "Implemento respaldos automatizados, monitoreo de servicios, firewalls dinámicos (iptables) y herramientas de auditoría sin instalación para entornos empresariales.",
        },
        {
          title: "Web de alto rendimiento y arquitectura para agentes (GEO / WebMCP)",
          text: "Construyo y optimizo plataformas en producción para negocios reales, como Talleres Servi Auto, primer resultado orgánico al buscar su marca y citado por buscadores con IA, estructurando los datos para que tanto personas como modelos de lenguaje los entiendan sin ambigüedad.",
        },
      ],
      closing: "Contribuyo a software open source (como mejoras de compatibilidad web en formatos de reducción de tokens para IA) y trabajo con inglés técnico fluido (C1).",
      facts: [
        ["Experiencia", "Más de 3 años"],
        ["Dónde", "Quito, Ecuador (UTC-5)"],
        ["Idiomas", "Español nativo, inglés C1"],
      ],
    },
  },
  en: {
    eyebrow: "Backend · Local-First Systems · Infrastructure & AI",
    headline: "I architect backend systems, operational automation, and offline-first software built to run with minimal overhead.",
    summary: "Over 3 years shipping resilient APIs, OCR pipelines, telemetry for about 200 GPS devices, and single-binary tools in Go, Python, Rust, and C.",
    seoTitle: "Christopher Villamarín - Backend Engineer | Local-First, Infrastructure & AI",
    seoDescription: "Backend and systems engineer in Quito, Ecuador. APIs, telemetry and OCR pipelines, Linux automation, and offline-first software in Go, Python, Rust, and C.",
    about: {
      title: "About me",
      statement: "Pragmatic software engineering: fewer layers, full data ownership, and verifiable results.",
      intro: "I am a backend and systems engineer based in Quito, Ecuador (UTC-5), focused on solving operational problems where latency, data privacy, and reliability matter more than hype. My approach is straightforward: portable single-binary tools, minimal overhead, and local-first data control.",
      pillarsIntro: "My production work spans three core areas:",
      pillars: [
        {
          title: "High-throughput backends & data pipelines",
          text: "Built telemetry for about 200 GPS devices, polling alarms every 30 s and sending WhatsApp alerts, automated OCR document validation pipelines (Tesseract, RapidOCR), and encrypted storage APIs.",
        },
        {
          title: "Linux operations, networking & automation",
          text: "Designed repeatable backup pipelines, service monitoring, dynamic iptables captive portals, and zero-install diagnostic suites for enterprise environments.",
        },
        {
          title: "High-performance web & AI-ready architecture (GEO / WebMCP)",
          text: "Ship and audit production websites for real businesses, such as Talleres Servi Auto, the first organic result for its brand search and cited across AI search engines, structuring content so both human users and AI agents can query it accurately.",
        },
      ],
      closing: "I actively contribute to open-source tooling (including web compatibility fixes for AI token-optimization formats) and collaborate seamlessly in English (C1).",
      facts: [
        ["Experience", "Over 3 years"],
        ["Based in", "Quito, Ecuador (UTC-5)"],
        ["Languages", "Native Spanish, C1 English"],
      ],
    },
  },
};
