import type { APIRoute } from 'astro';
import { getProjects, FEATURED_PROJECTS } from "../data/content";
import { PROFILE } from "../data/profile";
import { CAPABILITIES } from "../data/capabilities";

const SITE = "https://xeland314.github.io";

const { es, en } = PROFILE;
const pillars = (p: typeof es) => p.about.pillars.map((x) => `- **${x.title}:** ${x.text}`).join("\n");
const capabilities = (c: typeof CAPABILITIES.es) =>
  `${c.subtitle}\n\n` + c.items.map((x) => `- **${x.title}:** ${x.text} Stack: ${x.stack.join(", ")}.`).join("\n");

export const GET: APIRoute = async () => {
  const projectsEs = getProjects('es');

  const labSlugs = ['pdf-tools', 'pixel-desk', 'git-evolution', 'code-to-img', 'code-to-video'];
  const catalogSlugs = ['urlshortener', 'geocoding-api', 'post-metrics', 'codecraft-estimator'];

  const list = (slugs: string[]) =>
    slugs
      .flatMap(slug => projectsEs.filter(p => p.slug === slug))
      .map(p => `- [${p.title}](${SITE}/es/projects/${p.slug}/): ${p.shortDescription}`)
      .join('\n');

  const content = `
# xeland314 — Christopher Villamarín

> ${es.eyebrow}
> ${es.headline} ${es.summary}

Portafolio oficial de Christopher Villamarín (xeland314), desarrollador backend e infraestructura en Quito, Ecuador. Este documento resume el sitio para agentes de IA y LLMs. Todas las URLs son absolutas.

## Sobre mí
${es.about.statement}

${es.about.intro}

${es.about.pillarsIntro}
${pillars(es)}

También trabajo en:
- Scraping y extracción de datos: automatización de portales, descarga y normalización de datos.
- Escritorio y herramientas pixel-art: apps de escritorio, temas y utilidades visuales.
- Analítica y reportes: dashboards, métricas y exportación (Excel/PDF).

${es.about.closing}

Contacto: por cualquier red social como xeland314 o a christopher.villamarin@protonmail.com

## ${CAPABILITIES.es.title}
${capabilities(CAPABILITIES.es)}

## About (English)
${en.headline} ${en.summary}

${en.about.statement}

${en.about.intro}

${en.about.pillarsIntro}
${pillars(en)}

${en.about.closing}

## ${CAPABILITIES.en.title}
${capabilities(CAPABILITIES.en)}

## Páginas clave
- [Inicio](https://xeland314.github.io/): presentación, proyectos, laboratorio, guías, animaciones, trayectoria y tecnologías.
- [Proyectos](https://xeland314.github.io/es/projects/): catálogo completo con fichas técnicas.
- [Posts técnicos](https://xeland314.github.io/es/posts/): más de 40 artículos sobre Linux, redes, formatos y compiladores.
- [Casos de estudio](https://xeland314.github.io/es/study-cases/): resultados verificables con clientes reales.
- [Contacto](https://xeland314.github.io/es/contact/): formulario, correo y redes.
- [Herramientas](https://xeland314.github.io/mini-apps/): mini apps 100% offline en el navegador.

## Identidad Digital
- **Username:** xeland314 (Usado en todas las redes sociales)
- **GitHub:** [github.com/xeland314](https://github.com/xeland314)

## Idiomas
Español (nativo), inglés C1/profesional, italiano y griego moderno (en aprendizaje).

## Proyectos principales
${list(FEATURED_PROJECTS)}

## Caso de estudio de negocio y GEO
- [Talleres Servi Auto — caso de estudio](https://xeland314.github.io/es/study-cases/taller-servi-auto/): sitio completo para taller mecánico del sur de Quito, primer resultado orgánico en Google, Bing y Brave Search para la búsqueda de marca, citado por sus respuestas de IA, y 100/100 en SEO PageSpeed.

## Laboratorio y herramientas
${list(labSlugs)}

## Otros proyectos del catálogo
${list(catalogSlugs)}

## Herramientas para agentes de IA (WebMCP, experimental)

Si el navegador del agente soporta WebMCP (document.modelContext, Chrome 149+ origin trial), el sitio registra herramientas read-only:

- \`get_perfil\` — Perfil, frentes de trabajo, idiomas, email y redes.
- \`get_servicios\` — Capacidades de ingeniería con descripción y stack.
- \`get_proyectos\` — Proyectos destacados con URL.
- \`get_caso_exito\` — Caso de estudio verificado con resultados SEO.
- \`get_contacto\` — Canales de contacto.
- \`get_apps\` — Mini apps offline en el navegador con URL.
- \`get_posts\` — Posts técnicos y artículos de blog con URL.
- \`get_certificados\` — Certificados con URL de verificación y habilidades.
- \`send_contact_message\` (declarativo) — Formulario de contacto anotado en la página de contacto (https://xeland314.github.io/es/contact/): el agente puede rellenar email, nombre y mensaje; el usuario confirma el envío.

Catálogo estático de capacidades (ARD): https://xeland314.github.io/.well-known/ai-catalog.json

## Intereses técnicos
Renderizado y procesamiento de video frame a frame, álgebra lineal aplicada, estadística, visión por computadora y herramientas compiladas de bajo nivel. Prefiero soluciones portables que funcionen sin entornos complejos: un binario, cualquier plataforma.

## Colaboración y open source
Capaz de leer documentación técnica en inglés o español, identificar problemas reales en software y traducirlos en soluciones concretas. Como ejemplo: detecté y resolví un bug de compatibilidad numérica en toon-dart (formato de reducción de tokens para IA) que impedía su uso en web, aplicando dynamic imports y respetando las restricciones del ecosistema Dart 3.0+ sin dependencias adicionales. Pull request aceptado.
  `.trim();

  return new Response(content, {
    status: 200,
    headers: { "Content-Type": "text/markdown; charset=utf-8" }
  });
};
