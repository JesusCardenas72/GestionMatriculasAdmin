import { useState, type ComponentType, type CSSProperties } from "react";
import { Award, BellRing, CalendarClock, ChevronDown, ClipboardCheck, Mail, PenLine } from "lucide-react";

export interface OpcionEmail {
  id: string;
  etiqueta: string;
  descripcion: string;
  icono: ComponentType<{ className?: string; style?: CSSProperties }>;
  /** Color del icono y de su fondo. */
  tinta: string;
  fondo: string;
  onClick: () => void;
  /** Motivo por el que no se puede usar (se muestra al pasar el ratón). */
  noDisponible?: string | null;
}

interface Props {
  readOnly: boolean;
  disabled?: boolean;
  /** null si la matrícula no tiene estado en la nube (no hay correo de situación). */
  onSituacion: (() => void) | null;
  onGenerico: () => void;
  onHorario: () => void;
  onCertificadoHorario: () => void;
  /** Envío masivo del recordatorio del 2.º plazo (pago fraccionado). */
  onRecordatorioFraccionado: () => void;
}

const SOLO_LECTURA = "No disponible en modo Solo Lectura";

/**
 * Botón «e-Mail's» de la ficha Local (junto a los tres puntos): reúne todos los
 * correos que se pueden enviar al alumno. Se abre igual que el menú ⋮.
 */
export default function MenuEmails({
  readOnly,
  disabled,
  onSituacion,
  onGenerico,
  onHorario,
  onCertificadoHorario,
  onRecordatorioFraccionado,
}: Props) {
  const [abierto, setAbierto] = useState(false);

  const opciones: OpcionEmail[] = [
    {
      id: "generico",
      etiqueta: "Genérico",
      descripcion: "Mensaje libre para cualquier aviso",
      icono: PenLine,
      tinta: "var(--tc-primary)",
      fondo: "var(--tc-primary-tint)",
      onClick: onGenerico,
      noDisponible: readOnly ? SOLO_LECTURA : null,
    },
    {
      id: "situacion",
      etiqueta: "Situación de la matrícula",
      descripcion: "Tramitada o documentación pendiente",
      icono: ClipboardCheck,
      tinta: "var(--tc-success-ink)",
      fondo: "var(--tc-success-bg)",
      onClick: () => onSituacion?.(),
      noDisponible: readOnly
        ? SOLO_LECTURA
        : !onSituacion
          ? "Esta matrícula aún no tiene estado en la nube"
          : null,
    },
    {
      id: "horario",
      etiqueta: "Horario",
      descripcion: "Su horario de clases",
      icono: CalendarClock,
      tinta: "var(--tc-info-ink)",
      fondo: "var(--tc-info-bg)",
      onClick: onHorario,
      noDisponible: readOnly ? SOLO_LECTURA : null,
    },
    {
      id: "certificado",
      etiqueta: "Certificado horario",
      descripcion: "Firmado por Secretaría",
      icono: Award,
      tinta: "var(--tc-violet-ink)",
      fondo: "var(--tc-violet-bg)",
      onClick: onCertificadoHorario,
    },
  ];

  const elegir = (o: OpcionEmail) => {
    if (o.noDisponible) return;
    setAbierto(false);
    o.onClick();
  };

  return (
    <div className="relative" onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={abierto}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
        style={{ border: "1px solid var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--tc-bg-panel)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "var(--tc-card)"; }}
      >
        <Mail className="w-4 h-4" style={{ color: "var(--tc-primary)" }} />
        e-Mail's
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {abierto && !disabled && (
        <div className="absolute right-0 top-full w-72" style={{ zIndex: 50 }} role="menu">
          <div className="h-1" />
          <div
            className="rounded-xl border overflow-hidden py-1"
            style={{
              background: "var(--tc-card)",
              borderColor: "var(--tc-border)",
              boxShadow: "0 10px 30px -8px rgba(45,36,29,0.18)",
            }}
          >
            {opciones.map((o) => (
              <FilaOpcion key={o.id} opcion={o} onElegir={() => elegir(o)} />
            ))}
            <div className="mx-3 my-1" style={{ borderTop: "1px solid var(--tc-border-soft)" }} />
            <p className="px-3 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
              Envío a varios alumnos
            </p>
            <FilaOpcion
              opcion={{
                id: "fraccionado",
                etiqueta: "Recordatorio 2.º plazo de la tasa",
                descripcion: "A todos los de pago fraccionado",
                icono: BellRing,
                tinta: "var(--tc-warn-ink)",
                fondo: "var(--tc-warn-bg)",
                onClick: onRecordatorioFraccionado,
                noDisponible: readOnly ? SOLO_LECTURA : null,
              }}
              onElegir={() => {
                if (readOnly) return;
                setAbierto(false);
                onRecordatorioFraccionado();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function FilaOpcion({ opcion: o, onElegir }: { opcion: OpcionEmail; onElegir: () => void }) {
  const Icono = o.icono;
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onElegir}
      disabled={!!o.noDisponible}
      title={o.noDisponible ?? o.descripcion}
      className="w-full text-left px-3 py-2 flex items-center gap-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
    >
      <span
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: o.fondo, color: o.tinta }}
      >
        <Icono className="w-4 h-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium" style={{ color: "var(--tc-ink)" }}>{o.etiqueta}</span>
        <span className="block text-[12px] truncate" style={{ color: "var(--tc-ink-mute)" }}>{o.descripcion}</span>
      </span>
    </button>
  );
}
