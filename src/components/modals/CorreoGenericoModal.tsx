import { useEffect, useState } from "react";
import { AlertCircle, CloudDownload, FileText, Loader2, Paperclip, PenLine, Send, X } from "lucide-react";
import type { AppConfig } from "../../../electron/config-store";
import type { MatriculaLocal } from "../../api/types";
import { adjuntoDesdeArchivo, enviarEmail, type AdjuntoEmail } from "../../api/email";
import { cursosStore } from "../../api/cursosStore";
import { obtenerPDF } from "../../api/solicitudes";
import { nombreAdjuntoSolicitud } from "../EnviarSolicitudEmailModal";
import { asuntoGenerico } from "../../utils/emailAsuntos";
import { buildCorreoGenericoHtml } from "../../utils/emailsAlumno";
import { CampoAsunto } from "../CampoAsunto";
import { SelectorAspecto, SelectorPlantilla } from "../PersonalizarCorreo";
import { ICONO_CORREO_POR_DEFECTO, TEMA_CORREO_POR_DEFECTO, type PlantillaCorreo } from "../../utils/temasCorreo";
import { CampoDestinatarios, useDestinatarios } from "../CampoDestinatarios";

/** Tipos de archivo que se pueden adjuntar al correo genérico. */
const EXTENSIONES_ADJUNTO = ["pdf", "jpg", "jpeg", "png", "doc", "docx", "xls", "xlsx", "odt", "txt"];
/** El Flow de correo no admite mensajes muy grandes. */
const MAX_ADJUNTOS_MB = 20;

interface Props {
  config: AppConfig;
  /** Curso escolar del selector de la cabecera: carpeta donde está guardado el PDF. */
  curso: string;
  matricula: Pick<
    MatriculaLocal,
    "localId" | "rowId" | "nombre" | "apellidos" | "email" | "ensenanzaCurso" | "especialidad"
  >;
  onEnviado: () => void;
  onCancel: () => void;
}

const tamanoMb = (a: AdjuntoEmail) => (a.ContentBytes.length * 3) / 4 / 1024 / 1024;

/**
 * Correo libre a un alumno (menú e-Mail's → Genérico): asunto, título y texto a
 * elegir, con adjuntos opcionales. Sirve para cualquier aviso durante el curso.
 */
/** Estado del PDF de la matrícula guardado en este equipo. */
type PdfMatricula =
  | { tipo: "cargando" }
  | { tipo: "listo"; base64: string }
  | { tipo: "no-hay" }
  | { tipo: "error"; motivo: string };

export default function CorreoGenericoModal({ config, curso, matricula, onEnviado, onCancel }: Props) {
  const destinatarios = useDestinatarios(matricula.email ?? "");
  const [asunto, setAsunto] = useState(asuntoGenerico());
  const [titulo, setTitulo] = useState("Comunicación de Secretaría");
  const [mensaje, setMensaje] = useState("");
  const [conFicha, setConFicha] = useState(true);
  const [tema, setTema] = useState(TEMA_CORREO_POR_DEFECTO.id);
  const [icono, setIcono] = useState(ICONO_CORREO_POR_DEFECTO);
  const aplicarPlantilla = (p: PlantillaCorreo) => {
    setAsunto(p.asunto || asuntoGenerico());
    setTitulo(p.titulo);
    setMensaje(p.mensaje);
    setConFicha(p.conFicha);
    setTema(p.tema);
    setIcono(p.icono);
  };
  const [adjuntos, setAdjuntos] = useState<AdjuntoEmail[]>([]);
  const [pdf, setPdf] = useState<PdfMatricula>({ tipo: "cargando" });
  const [adjuntarPdf, setAdjuntarPdf] = useState(false);
  const [trayendoPdf, setTrayendoPdf] = useState(false);
  const nombrePdf = nombreAdjuntoSolicitud(matricula);

  // El PDF de la matrícula (con los documentos que se le han ido añadiendo) se
  // guarda con la clave rowId, o localId si la matrícula no está en la nube.
  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        let base64 = await cursosStore.leerPdf(curso, matricula.rowId ?? matricula.localId);
        if (!base64 && matricula.rowId) base64 = await cursosStore.leerPdf(curso, matricula.localId);
        if (vivo) setPdf(base64 ? { tipo: "listo", base64 } : { tipo: "no-hay" });
      } catch (e) {
        if (vivo) setPdf({ tipo: "error", motivo: (e as Error).message });
      }
    })();
    return () => { vivo = false; };
  }, [curso, matricula.rowId, matricula.localId]);

  async function traerPdfDeLaNube() {
    if (!matricula.rowId) return;
    setTrayendoPdf(true);
    try {
      const r = await obtenerPDF(config, matricula.rowId);
      if (r.contentBase64) {
        setPdf({ tipo: "listo", base64: r.contentBase64 });
        setAdjuntarPdf(true);
      } else {
        setPdf({ tipo: "error", motivo: "La matrícula tampoco tiene PDF en la nube." });
      }
    } catch (e) {
      setPdf({ tipo: "error", motivo: (e as Error).message });
    } finally {
      setTrayendoPdf(false);
    }
  }
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailHtml = buildCorreoGenericoHtml({
    nombre: matricula.nombre,
    apellidos: matricula.apellidos,
    ensenanzaCurso: matricula.ensenanzaCurso,
    especialidad: matricula.especialidad,
    titulo,
    mensaje,
    conFicha,
    tema,
    icono,
  });
  const adjuntosEnvio: AdjuntoEmail[] = [
    ...(adjuntarPdf && pdf.tipo === "listo" ? [{ Name: nombrePdf, ContentBytes: pdf.base64 }] : []),
    ...adjuntos.filter((a) => !(adjuntarPdf && a.Name === nombrePdf)),
  ];
  const totalMb = adjuntosEnvio.reduce((s, a) => s + tamanoMb(a), 0);
  const motivo =
    destinatarios.motivo ??
    (!asunto.trim() ? "Escribe el asunto." : null) ??
    (!mensaje.trim() ? "Escribe el mensaje." : null) ??
    (totalMb > MAX_ADJUNTOS_MB ? `Los adjuntos superan ${MAX_ADJUNTOS_MB} MB.` : null);

  async function anadirAdjunto() {
    const archivo = await window.adminAPI.informe.seleccionarArchivo(EXTENSIONES_ADJUNTO);
    if (!archivo) return;
    setAdjuntos((a) =>
      a.some((x) => x.Name === archivo.fileName)
        ? a
        : [...a, adjuntoDesdeArchivo({ nombre: archivo.fileName, base64: archivo.base64 })],
    );
  }

  async function enviar() {
    if (motivo) return;
    setEnviando(true);
    setError(null);
    try {
      await enviarEmail(config, {
        email: destinatarios.texto,
        nombre: `${matricula.nombre} ${matricula.apellidos}`.trim(),
        asunto,
        emailHtml,
        adjuntos: adjuntosEnvio,
      });
      onEnviado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const etiqueta = "block text-xs font-semibold uppercase tracking-wide mb-1.5";
  const campo = "w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2";
  const estiloCampo = { borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-6 overflow-y-auto"
      style={{ background: "var(--tc-surface-overlay)" }}
    >
      <div
        role="dialog"
        aria-label="Correo genérico al alumno"
        className="rounded-2xl shadow-2xl w-full flex flex-col"
        style={{ maxWidth: 1080, maxHeight: "calc(100vh - 48px)", background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--tc-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--tc-primary-tint)" }}>
              <PenLine className="w-5 h-5" style={{ color: "var(--tc-primary)" }} />
            </div>
            <div>
              <h2 className="text-base font-semibold" style={{ color: "var(--tc-ink)" }}>Correo genérico</h2>
              <p className="text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                {matricula.nombre} {matricula.apellidos} · {matricula.ensenanzaCurso}
              </p>
            </div>
          </div>
          <button onClick={onCancel} disabled={enviando} aria-label="Cerrar" className="p-1.5 rounded-md disabled:opacity-50" style={{ color: "var(--tc-ink-mute)" }}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          <div className="w-80 shrink-0 flex flex-col p-5 gap-4 overflow-y-auto" style={{ borderRight: "1px solid var(--tc-border)" }}>
            <SelectorPlantilla
              valores={{ titulo, asunto, mensaje, conFicha, tema, icono }}
              onAplicar={aplicarPlantilla}
              disabled={enviando}
            />
            <CampoDestinatarios emailMatricula={matricula.email ?? ""} destinatarios={destinatarios} disabled={enviando} />
            <CampoAsunto value={asunto} onChange={setAsunto} disabled={enviando} />

            <div>
              <label htmlFor="generico-titulo" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Título del correo</label>
              <input
                id="generico-titulo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value.slice(0, 80))}
                disabled={enviando}
                className={campo}
                style={estiloCampo}
              />
            </div>

            <div>
              <label htmlFor="generico-mensaje" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Mensaje</label>
              <p className="text-xs mb-2 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                El saludo («Estimado/a …») y la firma de Secretaría se ponen solos. Deja una línea en blanco para separar párrafos.
              </p>
              <textarea
                id="generico-mensaje"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value.slice(0, 5000))}
                rows={10}
                autoFocus
                disabled={enviando}
                className={`${campo} resize-y leading-relaxed`}
                style={estiloCampo}
                placeholder="Le informamos de que…"
              />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: "var(--tc-ink-soft)" }}>
              <input type="checkbox" checked={conFicha} onChange={(e) => setConFicha(e.target.checked)} disabled={enviando} />
              Incluir la ficha con la enseñanza y especialidad
            </label>

            <SelectorAspecto tema={tema} icono={icono} onTema={setTema} onIcono={setIcono} disabled={enviando} />

            <div>
              <span className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Adjuntos (opcional)</span>
              <div
                className="rounded-lg p-2.5 mb-2"
                style={{ background: "var(--tc-bg-panel)", border: "1px solid var(--tc-border-soft)" }}
              >
                {pdf.tipo === "listo" ? (
                  <label className="flex items-start gap-2 text-xs cursor-pointer" style={{ color: "var(--tc-ink)" }}>
                    <input
                      type="checkbox"
                      checked={adjuntarPdf}
                      onChange={(e) => setAdjuntarPdf(e.target.checked)}
                      disabled={enviando}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-medium">
                        <FileText className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--tc-primary)" }} />
                        PDF de la matrícula
                      </span>
                      <span className="block truncate" style={{ color: "var(--tc-ink-mute)" }} title={nombrePdf}>
                        Con los documentos añadidos · {Math.max(1, Math.round(tamanoMb({ Name: "", ContentBytes: pdf.base64 }) * 1024))} KB
                      </span>
                    </span>
                  </label>
                ) : pdf.tipo === "cargando" ? (
                  <span className="flex items-center gap-2 text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Buscando el PDF de la matrícula…
                  </span>
                ) : (
                  <div className="text-xs leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                    {pdf.tipo === "error"
                      ? `No se pudo obtener el PDF de la matrícula: ${pdf.motivo}`
                      : "Esta matrícula no tiene PDF guardado en este equipo."}
                    {matricula.rowId && config.urlObtenerPdf && (
                      <button
                        type="button"
                        onClick={() => void traerPdfDeLaNube()}
                        disabled={enviando || trayendoPdf}
                        className="mt-1.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border disabled:opacity-50"
                        style={{ borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" }}
                      >
                        {trayendoPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudDownload className="w-3.5 h-3.5" />}
                        Traerlo de la nube
                      </button>
                    )}
                  </div>
                )}
              </div>
              {adjuntos.map((a) => (
                <div key={a.Name} className="flex items-center gap-2 text-xs mb-1" style={{ color: "var(--tc-ink)" }}>
                  <Paperclip className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--tc-primary)" }} />
                  <span className="truncate flex-1" title={a.Name}>{a.Name}</span>
                  <span className="tabular-nums" style={{ color: "var(--tc-ink-mute)" }}>{Math.max(1, Math.round(tamanoMb(a) * 1024))} KB</span>
                  <button
                    type="button"
                    onClick={() => setAdjuntos((l) => l.filter((x) => x.Name !== a.Name))}
                    disabled={enviando}
                    aria-label={`Quitar ${a.Name}`}
                    className="p-0.5 rounded"
                    style={{ color: "var(--tc-ink-mute)" }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => void anadirAdjunto()}
                disabled={enviando}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-50"
                style={{ borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" }}
              >
                <Paperclip className="w-3.5 h-3.5" />
                Añadir archivo…
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--tc-bg-panel)" }}>
            <p className="text-xs text-center mb-3 font-medium uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
              Vista previa del email
            </p>
            <iframe
              srcDoc={emailHtml}
              title="Vista previa del email"
              className="w-full rounded-xl shadow bg-[var(--tc-surface)]"
              style={{ minHeight: 620, border: "1px solid var(--tc-border)" }}
              sandbox="allow-same-origin"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0 rounded-b-2xl" style={{ borderTop: "1px solid var(--tc-border)", background: "var(--tc-bg-panel)" }}>
          {error && (
            <div role="alert" className="mr-auto flex items-start gap-2 text-xs leading-relaxed min-w-0" style={{ color: "var(--tc-danger-ink)" }}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="min-w-0 break-words"><strong>El correo no ha salido.</strong> Motivo: {error}</span>
            </div>
          )}
          <button onClick={onCancel} disabled={enviando} className="px-4 py-2 text-sm rounded-lg disabled:opacity-50" style={{ color: "var(--tc-ink-soft)" }}>
            Cancelar
          </button>
          <button
            onClick={() => void enviar()}
            disabled={enviando || !!motivo}
            title={motivo ?? undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm text-white rounded-lg disabled:opacity-50 font-semibold shadow-sm"
            style={{ background: "var(--tc-primary)" }}
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {error ? "Reintentar envío" : "Enviar correo"}
          </button>
        </div>
      </div>
    </div>
  );
}
