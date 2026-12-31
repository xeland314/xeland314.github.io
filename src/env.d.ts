/// <reference types="astro/client" />

declare namespace astroHTML.JSX {
  /**
   * Regla del proyecto, la aplica `npm run check`: en los .astro se usa `<Image>` de "astro:assets",
   * que exige medidas (sin saltos al cargar) y optimiza lo que está en src/assets.
   *
   * Si de verdad hace falta un `<img>` (p. ej. el src lo pone un script), hay que decir por qué:
   * `<img data-usa-Image-de-astro-assets-o-explica-por-que="el src lo pone el script" … />`
   */
  interface ImgHTMLAttributes {
    "data-usa-Image-de-astro-assets-o-explica-por-que": string;
  }
  interface IframeHTMLAttributes {
    credentialless?: boolean | string;
  }
}
