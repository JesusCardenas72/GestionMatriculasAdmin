import { Link2 } from "lucide-react";

interface Props {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}

/**
 * Botón bien visible para una ampliación que aún no está enlazada con la
 * matrícula que amplía. Se usa en la cabecera de SolicitudDetail y LocalDetail.
 */
export default function BotonEnlazarAmpliacion({
  onClick,
  disabled,
  title = "Buscar la matrícula que se amplía y enlazarla",
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 shadow-sm transition-colors cursor-pointer hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: "var(--tc-danger-bg)",
        color: "var(--tc-danger-ink)",
        borderColor: "var(--tc-danger-ink)",
      }}
    >
      <Link2 size={14} strokeWidth={2.5} />
      Sin enlazar · Enlazar con su matrícula
    </button>
  );
}
