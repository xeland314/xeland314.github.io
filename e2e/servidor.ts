import { preview } from "astro";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext { url: string }
}

/** Sirve dist/ mientras duran las pruebas. Con E2E_URL se prueba ese sitio y no se sirve nada. */
export default async function setup(project: TestProject) {
  if (process.env.E2E_URL) {
    project.provide("url", process.env.E2E_URL.replace(/\/$/, ""));
    return;
  }
  const servidor = await preview({ logLevel: "error", server: { port: 4399 } });
  project.provide("url", `http://localhost:${servidor.port}`);
  return () => servidor.stop();
}
