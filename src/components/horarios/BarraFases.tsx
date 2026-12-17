import { useEffect, useState, type ReactNode } from "react";
import { Activity, ChevronDown, ChevronRight, Clock, History, RotateCcw } from "lucide-react";
import type { HorariosCursoData, HorariosSnapshotRef } from "../../../electron/horarios-data-store";
import type { CargaHorarios } from "../../horarios/types";

/**
 * Fases de la pantalla Horarios, en el orden en que se trabaja cada curso:
 *   1 · Preparar     alumnado fantasma, generar el Excel y cargarlo relleno
 *   2 · Revisar      horario de cada alumno, certificado y descargas
 *   3 · Comunicar    correos, listados por asignatura y documento de grupos
 * «Seguimiento» (campañas enviadas y cobertura) no es un paso de la serie: es
 * el botón `BotonSeguimiento`, a la derecha de la barra junto a «Comprobar».
 */
export type Fase = "preparar" | "revisar" | "comunicar" | "seguimiento";
export type SubComunicar = "correos" | "listados" | "grupos";

export interface DefFase {
  id: Fase;
  n: number;
  texto: string;
  /** Aviso con número junto al nombre (no se muestra si es 0). */
  aviso?: { n: number; texto: string; tono: "aviso" | "neutro" };
  titulo: string;
}

export function BarraFases({
  fases,
  activa,
  onIr,
  derecha,
}: {
  fases: DefFase[];
  activa: Fase;
  onIr: (f: Fase) => void;
  /** Lo que va a la derecha (selector de carga). */
  derecha?: ReactNode;
}) {
  return (
    <div className="h-12 shrink-0 border-b border-[var(--tc-border)] bg-[var(--tc-card)] px-3 flex items-stretch gap-0.5">
      <nav aria-label="Fases de Horarios" className="flex items-stretch gap-0.5 min-w-0 overflow-x-auto">
        {fases.map((f, i) => {
          const esActiva = f.id === activa;
          return (
            <div key={f.id} className="flex items-stretch">
              {i > 0 && (
                <ChevronRight aria-hidden className="w-3.5 h-3.5 self-center text-[var(--tc-ink-mute)] opacity-60" />
              )}
              <button
                type="button"
                onClick={() => onIr(f.id)}
                title={f.titulo}
                aria-current={esActiva ? "page" : undefined}
                className={
                  "px-3 flex items-center gap-2 text-sm font-medium border-b-2 transition whitespace-nowrap " +
                  (esActiva
                    ? "border-[var(--tc-primary)] text-[var(--tc-primary)]"
                    : "border-transparent text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)] hover:border-[var(--tc-border)]")
                }
              >
                <span
                  aria-hidden
                  className={
                    "inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold " +
                    (esActiva ? "bg-[var(--tc-primary)] text-white" : "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]")
                  }
                >
                  {f.n}
                </span>
                {f.texto}
                {!!f.aviso?.n && (
                  <span
                    title={f.aviso.texto}
                    className="inline-flex items-center px-1.5 h-[18px] rounded-full text-[11px] font-semibold border"
                    style={
                      f.aviso.tono === "aviso"
                        ? { background: "var(--tc-warn-bg)", color: "var(--tc-warn-ink)", borderColor: "var(--tc-warn-border)" }
                        : { background: "var(--tc-bg-panel)", color: "var(--tc-ink-soft)", borderColor: "var(--tc-border)" }
                    }
                  >
                    {f.aviso.texto}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </nav>
      <div className="ml-auto flex items-center gap-2 pl-3 shrink-0">{derecha}</div>
    </div>
  );
}

/**
 * «Seguimiento» (campañas enviadas y cobertura): no es un paso de la serie,
 * sino un botón a la derecha de la barra, junto a «Comprobar».
 */
export function BotonSeguimiento({
  activo,
  envios,
  onClick,
}: {
  activo: boolean;
  /** Número de campañas de correo guardadas. */
  envios: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      title="Campañas de correo enviadas y quién ha recibido su horario"
      className={
        "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition border whitespace-nowrap " +
        (activo
          ? "border-[var(--tc-primary-border)] bg-[var(--tc-primary-tint)] text-[var(--tc-primary)]"
          : "border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)]")
      }
    >
      <Activity className="w-4 h-4" />
      Seguimiento
      {envios > 0 && (
        <span className="inline-flex items-center px-1.5 h-[18px] rounded-md text-[11px] font-semibold border bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]">
          {envios} envío{envios === 1 ? "" : "s"}
        </span>
      )}
    </button>
  );
}

export type VersionListadoComunicar = "alumnos" | "profesores";

/**
 * Interruptor «Para el alumnado / Para el profesorado» de los listados por
 * asignatura: un carril hundido (bajorrelieve) con una pastilla en relieve que
 * se desliza a la opción elegida. Entra deslizándose al abrir la subpestaña.
 */
export function InterruptorVersionListado({
  valor,
  onCambiar,
}: {
  valor: VersionListadoComunicar;
  onCambiar: (v: VersionListadoComunicar) => void;
}) {
  const opciones: { id: VersionListadoComunicar; texto: string; titulo: string }[] = [
    { id: "alumnos", texto: "Para el alumnado", titulo: "Nombre completo + Especialidad, para publicar." },
    { id: "profesores", texto: "Para el profesorado", titulo: "Añade email y teléfono del alumno. Uso interno." },
  ];
  const derecha = valor === "profesores";
  return (
    <div
      role="radiogroup"
      aria-label="Para quién es el listado"
      className="tc-entra-deslizando relative grid grid-cols-2 p-[3px] rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg-panel)]"
      style={{
        // Bajorrelieve: sombra interior arriba-izquierda y brillo abajo-derecha.
        boxShadow:
          "inset 2px 2px 4px rgba(0,0,0,0.16), inset -2px -2px 4px rgba(255,255,255,0.55), 0 1px 0 rgba(255,255,255,0.6)",
      }}
    >
      <span
        aria-hidden
        className="absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-[var(--tc-card)] border border-[var(--tc-primary-border)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: derecha ? "translateX(100%)" : "translateX(0)",
          boxShadow: "0 1px 2px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.7)",
        }}
      />
      {opciones.map((o) => {
        const activa = o.id === valor;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={activa}
            title={o.titulo}
            onClick={() => onCambiar(o.id)}
            className={
              "relative z-10 px-3 py-0.5 text-[12px] font-semibold rounded-full whitespace-nowrap transition-colors duration-200 " +
              (activa ? "text-[var(--tc-primary)]" : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)]")
            }
          >
            {o.texto}
          </button>
        );
      })}
    </div>
  );
}

/** Subpestañas de «3 · Comunicar». */
export function SubpestanasComunicar({
  activa,
  onIr,
  versionListado,
  onCambiarVersionListado,
}: {
  activa: SubComunicar;
  onIr: (s: SubComunicar) => void;
  /** Si se pasa, el interruptor Alumnado/Profesorado aparece junto a «Listados por asignatura». */
  versionListado?: VersionListadoComunicar;
  onCambiarVersionListado?: (v: VersionListadoComunicar) => void;
}) {
  const opciones: { id: SubComunicar; texto: string; titulo: string }[] = [
    { id: "correos", texto: "Correos", titulo: "Enviar a cada alumno su horario por email" },
    { id: "listados", texto: "Listados por asignatura", titulo: "Listados para publicar o para el profesorado" },
    { id: "grupos", texto: "Documento de grupos", titulo: "Documento PDF paginado con una tabla por grupo" },
  ];
  return (
    <div
      role="tablist"
      aria-label="Qué comunicar"
      className="shrink-0 flex items-center gap-1 px-4 py-1.5 border-b border-[var(--tc-border)] bg-[var(--tc-bg)]"
    >
      {opciones.map((o) => (
        <div key={o.id} className="flex items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={o.id === activa}
            title={o.titulo}
            onClick={() => onIr(o.id)}
            className={
              "px-3 py-1 rounded-lg text-[13px] font-medium transition " +
              (o.id === activa
                ? "bg-[var(--tc-card)] text-[var(--tc-primary)] shadow-sm border border-[var(--tc-border)]"
                : "text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] border border-transparent")
            }
          >
            {o.texto}
          </button>
          {o.id === "listados" && activa === "listados" && versionListado && onCambiarVersionListado && (
            <InterruptorVersionListado valor={versionListado} onCambiar={onCambiarVersionListado} />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Qué horarios se están viendo, siempre a la vista: la carga actual (nombre y
 * fecha) o, en ámbar, un horario histórico del historial. Al pulsarlo se abre el
 * Historial de horarios para elegir otra carga.
 */
export function SelectorCarga({
  curso,
  carga,
  historico,
  onAbrirHistorial,
  onVolverActual,
}: {
  curso: string;
  carga: CargaHorarios | null;
  historico: { timestamp: string; fileName?: string } | null;
  onAbrirHistorial: () => void;
  onVolverActual: () => void;
}) {
  const [ultima, setUltima] = useState<HorariosSnapshotRef | null>(null);

  // Nombre y fecha de la última carga del Excel; se relee al cambiar lo cargado.
  useEffect(() => {
    let vigente = true;
    window.adminAPI.horarios.data
      .obtener(curso)
      .then((data: HorariosCursoData) => {
        if (!vigente) return;
        const u = (data.snapshots ?? [])
          .filter((s) => s.accion === "carga_excel")
          .reduce<HorariosSnapshotRef | null>((best, s) => (!best || s.timestamp > best.timestamp ? s : best), null);
        setUltima(u);
      })
      .catch(() => {
        if (vigente) setUltima(null);
      });
    return () => {
      vigente = false;
    };
  }, [curso, carga]);

  const fecha = (iso: string) =>
    new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

  if (historico) {
    return (
      <>
        <button
          type="button"
          onClick={onAbrirHistorial}
          title="Estás viendo una carga anterior. Los cambios y envíos deben hacerse sobre la carga actual. Pulsa para elegir otra."
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium whitespace-nowrap max-w-[320px] bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)] border-[var(--tc-warn-border)]"
        >
          <History className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Horario histórico · {fecha(historico.timestamp)}
            {historico.fileName ? ` · ${historico.fileName}` : ""}
          </span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
        </button>
        <button
          type="button"
          onClick={onVolverActual}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Volver a la actual
        </button>
      </>
    );
  }

  const nombre = carga ? ultima?.nombre || ultima?.fileName || carga.fileName || "" : "";
  return (
    <button
      type="button"
      onClick={onAbrirHistorial}
      title="Cargas y generaciones del Excel: ábrelas, ponles nombre o restáuralas"
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tc-border)] text-[13px] font-medium text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition whitespace-nowrap max-w-[340px]"
    >
      <Clock className="w-4 h-4 shrink-0" />
      <span className="truncate">
        {!carga
          ? "Sin horarios cargados · Historial"
          : `Carga actual${nombre ? `: «${nombre}»` : ""}${ultima ? ` · ${fecha(ultima.timestamp)}` : ""}`}
      </span>
      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
    </button>
  );
}
