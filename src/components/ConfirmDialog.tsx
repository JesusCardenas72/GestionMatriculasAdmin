import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CircleAlert, Info, Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  loading?: boolean;
  /**
   * Palabra que hay que escribir para poder confirmar (p. ej. «DESHACER»), en
   * acciones que no se pueden recuperar. Sin ella basta con pulsar el botón.
   */
  textoConfirmacion?: string;
  /** Aviso con un solo botón (sustituye a `alert`): sin «Cancelar». */
  soloAceptar?: boolean;
  /** Icono: aviso (triángulo, por defecto), información o error. */
  icono?: "aviso" | "info" | "error";
  onConfirm: () => void;
  onCancel: () => void;
}

const ICONOS = {
  aviso: { Icono: AlertTriangle, color: "var(--tc-warn-ink)" },
  info: { Icono: Info, color: "var(--tc-info-ink)" },
  error: { Icono: CircleAlert, color: "var(--tc-danger-ink)" },
} as const;

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "primary",
  loading,
  textoConfirmacion,
  soloAceptar,
  icono = "aviso",
  onConfirm,
  onCancel,
}: Props) {
  const [escrito, setEscrito] = useState("");
  const botonConfirmarRef = useRef<HTMLButtonElement>(null);

  // Como los cuadros del sistema: foco en el botón principal, Esc cancela.
  useEffect(() => {
    if (!open) return;
    if (!textoConfirmacion) botonConfirmarRef.current?.focus();
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        e.preventDefault();
        if (soloAceptar) onConfirm();
        else onCancel();
      }
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [open, textoConfirmacion, loading, soloAceptar, onConfirm, onCancel]);

  if (!open) return null;
  const { Icono, color: colorIcono } = ICONOS[icono];

  const falta =
    !!textoConfirmacion && escrito.trim().toUpperCase() !== textoConfirmacion.trim().toUpperCase();

  const confirmBg = tone === "danger" ? "var(--tc-danger-ink)" : "var(--tc-primary)";
  const confirmHoverBg = tone === "danger" ? "var(--tc-danger-border)" : "var(--tc-primary-dark)";

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center"
      style={{ background: "var(--tc-surface-overlay)" }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-titulo"
        className="rounded-xl shadow-xl max-w-md w-full mx-4 p-6"
        style={{ background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-start gap-3">
          <Icono className="w-6 h-6 mt-0.5 shrink-0" style={{ color: colorIcono }} />
          <div className="flex-1 min-w-0">
            <h3 id="confirm-dialog-titulo" className="text-lg font-semibold whitespace-pre-wrap" style={{ color: "var(--tc-ink)" }}>{title}</h3>
            {message && (
              <p className="mt-2 text-sm whitespace-pre-wrap break-words max-h-[50vh] overflow-y-auto" style={{ color: "var(--tc-ink-soft)" }}>
                {message}
              </p>
            )}
            {textoConfirmacion && (
              <label className="block mt-4 text-sm" style={{ color: "var(--tc-ink)" }}>
                Para confirmar, escribe <strong>{textoConfirmacion}</strong>:
                <input
                  type="text"
                  value={escrito}
                  onChange={(e) => setEscrito(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !falta && !loading) onConfirm();
                  }}
                  autoFocus
                  disabled={loading}
                  aria-label={`Escribe ${textoConfirmacion} para confirmar`}
                  className="mt-1.5 w-full px-3 py-2 rounded-md text-sm border outline-none"
                  style={{ borderColor: "var(--tc-border)", background: "var(--tc-card)", color: "var(--tc-ink)" }}
                />
              </label>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          {!soloAceptar && (
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-md disabled:opacity-50"
            style={{ color: "var(--tc-ink-soft)" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "var(--tc-border-soft)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
          >
            {cancelLabel}
          </button>
          )}
          <button
            ref={botonConfirmarRef}
            onClick={onConfirm}
            disabled={loading || falta}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-md text-white disabled:opacity-50"
            style={{ background: confirmBg }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = confirmHoverBg; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = confirmBg; }}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
