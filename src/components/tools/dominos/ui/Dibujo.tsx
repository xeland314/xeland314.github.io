/** Inserta un SVG generado por tablero.ts, que solo contiene números propios (nunca texto del usuario). */
export default function Dibujo({ svg, className = "" }: { svg: string; className?: string }) {
  return (
    <div
      className={`[&>svg]:max-w-full [&>svg]:h-auto [&>svg]:mx-auto ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
