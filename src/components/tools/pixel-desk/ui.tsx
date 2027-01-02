// Piezas que comparten los editores del creador de gatos.
import type { CatDesign } from "./design";

export const ROLE_NAMES = ["Cuerpo", "Rayas y manchas", "Pecho y patas", "Orejas", "Ojos", "Nariz"];

export function PixelBtn({
  children,
  onClick,
  primary,
  disabled,
  title,
  active,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  primary?: boolean;
  disabled?: boolean;
  title?: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={
        "px-3 py-2 text-[11px] tracking-wide border-2 transition-colors " +
        (primary
          ? "bg-[#f1a449] text-[#0b0b0b] border-[#c66624] font-bold hover:bg-[#ffb85f]"
          : "bg-[#161616] text-[#f9e6c6] hover:border-[#f1a449] " +
            (active ? "border-[#f1a449] text-[#f1a449]" : "border-[#2e2e2e]")) +
        (disabled ? " opacity-40 cursor-not-allowed " : " cursor-pointer ")
      }
    >
      {children}
    </button>
  );
}

/** Los colores del gato para pintar: 1-6, sus zonas; 7 en adelante, los extra. */
export function Swatches({ design, slot, onPick }: { design: CatDesign; slot: number; onPick: (slot: number) => void }) {
  return (
    <div className="grid grid-cols-6 lg:grid-cols-4 gap-1">
      {[...design.palette, ...design.extra].map((hex, ix) => {
        const name = ROLE_NAMES[ix] ?? `Extra ${ix - 5}`;
        return (
          <button
            key={ix}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={slot === ix + 1}
            onClick={() => onPick(ix + 1)}
            className={"h-9 border-2 cursor-pointer " + (slot === ix + 1 ? "border-[#f9e6c6]" : "border-[#2e2e2e]")}
            style={{ background: hex }}
          />
        );
      })}
    </div>
  );
}
