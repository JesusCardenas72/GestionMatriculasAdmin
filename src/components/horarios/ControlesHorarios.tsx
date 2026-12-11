import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import type { FormatoHorario } from "../../horarios/types";

/** Piezas compartidas por las fases de la pantalla Horarios. */

// ── Filtro de una sola opción, siempre visible y con su número ──────────────

export interface OpcionFiltro<F extends string> {
  id: F;
  texto: string;
  n?: number;
  titulo?: string;
}

export function FiltroSegmentado<F extends string>({
  opciones,
  valor,
  onCambiar,
  etiqueta,
}: {
  opciones: OpcionFiltro<F>[];
  valor: F;
  onCambiar: (f: F) => void;
  /** Nombre del grupo para lectores de pantalla. */
  etiqueta: string;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex items-center gap-1 flex-wrap">
      {opciones.map((o) => {
        const activa = o.id === valor;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={activa}
            title={o.titulo}
            onClick={() => onCambiar(o.id)}
            className={
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-medium border transition whitespace-nowrap " +
              (activa
                ? "bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] border-[var(--tc-primary)]"
                : "bg-[var(--tc-bg)] text-[var(--tc-ink-soft)] border-[var(--tc-border)] hover:text-[var(--tc-ink)]")
            }
          >
            {o.texto}
            {o.n !== undefined && <>{" "}<span className="tabular-nums opacity-80">{o.n}</span></>}
          </button>
        );
      })}
    </div>
  );
}

// ── Formato visual del horario (vista previa, descargas y correo) ───────────

export function SelectorFormato({
  formato,
  onCambiar,
}: {
  formato: FormatoHorario;
  onCambiar: (f: FormatoHorario) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Formato del horario"
      title="Se usa en la vista previa, en las descargas y en el correo"
      className="flex items-center rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)] p-0.5"
    >
      {([
        { id: "notas", label: "Notas", titulo: "Formato de notas adhesivas (hecho a mano)" },
        { id: "clasico", label: "Clásico", titulo: "Formato clásico con logos" },
      ] as const).map((opt) => (
        <button
          key={opt.id}
          type="button"
          aria-pressed={formato === opt.id}
          onClick={() => onCambiar(opt.id)}
          title={opt.titulo}
          className={
            "px-2.5 py-1 rounded-md text-xs font-medium transition " +
            (formato === opt.id
              ? "bg-[var(--tc-primary)] text-white"
              : "text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)]")
          }
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ── Botón con menú desplegable («Exportar ▾», «Comprobar ▾») ───────────────

export interface AccionMenu {
  id: string;
  texto: string;
  descripcion?: string;
  icono: ReactNode;
  onClick: () => void | Promise<void>;
  deshabilitada?: boolean;
}

export function MenuAcciones({
  acciones,
  ocupado = false,
  texto = "Exportar",
  icono,
  principal = false,
}: {
  acciones: AccionMenu[];
  /** Muestra el indicador de trabajo en el botón (generando PDF, etc.). */
  ocupado?: boolean;
  texto?: string;
  /** Icono delante del texto. */
  icono?: ReactNode;
  /** Botón relleno: la acción principal de la vista. */
  principal?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [abierto]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className={
          "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition " +
          (principal
            ? "bg-[var(--tc-primary)] text-white hover:opacity-90"
            : "border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)]")
        }
      >
        {ocupado ? <Loader2 className="w-4 h-4 animate-spin" /> : icono}
        {texto}
        <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {abierto && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 z-50 w-72 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] shadow-xl p-1"
        >
          {acciones.map((a) => (
            <button
              key={a.id}
              type="button"
              role="menuitem"
              disabled={a.deshabilitada || ocupado}
              onClick={() => {
                setAbierto(false);
                void a.onClick();
              }}
              className="w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-50"
            >
              <span className="mt-0.5 shrink-0 text-[var(--tc-primary)]">{a.icono}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[var(--tc-ink)]">{a.texto}</span>
                {a.descripcion && (
                  <span className="block text-[12px] leading-snug text-[var(--tc-ink-mute)]">{a.descripcion}</span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** El mismo menú con el texto «Exportar»: así se llama en todas las fases. */
export const MenuExportar = MenuAcciones;
