import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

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
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "primary",
  loading,
  textoConfirmacion,
  onConfirm,
  onCancel,
}: Props) {
  const [escrito, setEscrito] = useState("");
  if (!open) return null;

  const falta =
    !!textoConfirmacion && escrito.trim().toUpperCase() !== textoConfirmacion.trim().toUpperCase();

  const confirmBg = tone === "danger" ? "var(--tc-danger-ink)" : "var(--tc-primary)";
  const confirmHoverBg = tone === "danger" ? "var(--tc-danger-border)" : "var(--tc-primary-dark)";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "var(--tc-surface-overlay)" }}
    >
      <div
        className="rounded-xl shadow-xl max-w-md w-full mx-4 p-6"
        style={{ background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-[var(--tc-warn-ink)] mt-0.5" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold" style={{ color: "var(--tc-ink)" }}>{title}</h3>
            <p className="mt-2 text-sm whitespace-pre-wrap" style={{ color: "var(--tc-ink-soft)" }}>
              {message}
            </p>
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
          <button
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
