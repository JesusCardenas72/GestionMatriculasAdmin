import { useMemo, useState } from "react";
import { AlertCircle, CheckSquare, History, ListChecks, Mail, RotateCcw, Search, Send, Square, X } from "lucide-react";
import type { FormatoHorario, HorarioAlumno } from "../../horarios/types";
import { buildCursoLabel } from "../../horarios/types";
import {
  FILTROS_CORREOS,
  coincideBusqueda,
  contarPorFiltro,
  cumpleFiltroCorreos,
  type CriteriosFiltro,
  type FiltroCorreos,
} from "../../utils/filtrosHorarios";
import { FiltroSegmentado, SelectorFormato } from "./ControlesHorarios";

/**
 * «3 · Comunicar › Correos»: elegir a quién enviar el horario por email y
 * enviarlo. A la izquierda, la lista con sus filtros a la vista; a la derecha,
 * el panel de envío (selección, atajos, formato y botones).
 *
 * Las plazas fantasma no llegan aquí, y quien no tiene email nunca recibe correo
 * (lo filtra también quien abre la ventana de envío).
 */
export function CorreosPanel({
  alumnos,
  criterios,
  fechaEnvio,
  seleccionados,
  onCambiarSeleccion,
  filtro,
  onCambiarFiltro,
  formato,
  onCambiarFormato,
  cobertura,
  onVerCobertura,
  onEnviar,
  historico,
  onVolverActual,
  error,
}: {
  /** Alumnado real de la carga (sin plazas fantasma). */
  alumnos: HorarioAlumno[];
  criterios: CriteriosFiltro;
  /** Fecha ISO del último envío correcto, si lo hay. */
  fechaEnvio: (a: HorarioAlumno) => string | undefined;
  seleccionados: Set<string>;
  onCambiarSeleccion: (s: Set<string>) => void;
  filtro: FiltroCorreos;
  onCambiarFiltro: (f: FiltroCorreos) => void;
  formato: FormatoHorario;
  onCambiarFormato: (f: FormatoHorario) => void;
  cobertura: { recibidos: number; total: number };
  onVerCobertura: () => void;
  onEnviar: (claves: string[]) => void;
  historico: boolean;
  onVolverActual: () => void;
  error: string | null;
}) {
  const [busqueda, setBusqueda] = useState("");

  const cuenta = useMemo(
    () => contarPorFiltro(alumnos, FILTROS_CORREOS, (a, f) => cumpleFiltroCorreos(a, f, criterios)),
    [alumnos, criterios],
  );
  const visibles = useMemo(
    () => alumnos.filter((a) => cumpleFiltroCorreos(a, filtro, criterios) && coincideBusqueda(a, busqueda)),
    [alumnos, filtro, criterios, busqueda],
  );
  const pendientes = useMemo(
    () => alumnos.filter((a) => cumpleFiltroCorreos(a, "pendientes", criterios)),
    [alumnos, criterios],
  );
  const nuevosSinEnviar = useMemo(
    () => pendientes.filter((a) => criterios.esNuevo(a)),
    [pendientes, criterios],
  );
  const conEmail = useMemo(() => alumnos.filter((a) => (a.email ?? "").trim()), [alumnos]);

  const elegidos = alumnos.filter((a) => seleccionados.has(a.clave));
  const elegidosConEmail = elegidos.filter((a) => (a.email ?? "").trim());
  const elegidosSinEmail = elegidos.length - elegidosConEmail.length;

  const todosVisiblesElegidos = visibles.length > 0 && visibles.every((a) => seleccionados.has(a.clave));
  const alternarVisibles = () => {
    const s = new Set(seleccionados);
    if (todosVisiblesElegidos) visibles.forEach((a) => s.delete(a.clave));
    else visibles.forEach((a) => s.add(a.clave));
    onCambiarSeleccion(s);
  };
  const alternarUno = (clave: string) => {
    const s = new Set(seleccionados);
    if (s.has(clave)) s.delete(clave);
    else s.add(clave);
    onCambiarSeleccion(s);
  };
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

  return (
    <div className="flex-1 flex overflow-hidden min-h-0">
      {/* ── Lista de destinatarios ───────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col bg-[var(--tc-card)] border-r border-[var(--tc-border)]">
        <div className="p-3 border-b border-[var(--tc-border)] space-y-2">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--tc-ink-mute)]" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar alumno, curso o especialidad…"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)] text-sm outline-none focus:border-[var(--tc-primary)]"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <FiltroSegmentado
              etiqueta="Filtrar destinatarios"
              valor={filtro}
              onCambiar={onCambiarFiltro}
              opciones={[
                { id: "todos", texto: "Todos", n: cuenta.todos },
                { id: "pendientes", texto: "Pendientes", n: cuenta.pendientes, titulo: "Con email y sin ningún envío todavía" },
                { id: "enviados", texto: "Enviados", n: cuenta.enviados },
                { id: "sinEmail", texto: "Sin email", n: cuenta.sinEmail, titulo: "No se les puede enviar: falta el email en Local" },
                { id: "nuevos", texto: "Nuevos", n: cuenta.nuevos, titulo: "Matriculados que sustituyeron a un alumno fantasma" },
              ]}
            />
            <button
              type="button"
              onClick={alternarVisibles}
              disabled={visibles.length === 0}
              className="ml-auto inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
            >
              {todosVisiblesElegidos ? (
                <CheckSquare className="w-3.5 h-3.5 text-[var(--tc-primary)]" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              {todosVisiblesElegidos ? `Quitar estos (${visibles.length})` : `Marcar estos (${visibles.length})`}
            </button>
          </div>
        </div>

        <ul className="flex-1 overflow-y-auto">
          {visibles.map((a) => {
            const marcado = seleccionados.has(a.clave);
            const enviadoEl = fechaEnvio(a);
            const tieneEmail = !!(a.email ?? "").trim();
            const nuevo = criterios.esNuevo(a);
            return (
              <li key={a.clave} className="border-b border-[var(--tc-border-soft)]">
                <label
                  className={
                    "flex items-start gap-3 px-4 py-2 cursor-pointer transition " +
                    (marcado ? "bg-[var(--tc-primary-tint)]" : "hover:bg-[var(--tc-bg-panel)]")
                  }
                >
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={() => alternarUno(a.clave)}
                    aria-label={a.nombre}
                    className="mt-1 w-4 h-4 accent-[var(--tc-primary)]"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--tc-ink)] min-w-0">
                      <span className="truncate">{a.nombre || "—"}</span>
                      {nuevo && (
                        <span
                          title="Alumno nuevo (sustituyó a un alumno fantasma)"
                          className="shrink-0 px-1.5 py-px rounded-full text-[10px] font-bold border bg-orange-100 text-orange-700 border-orange-200"
                        >
                          NUEVO
                        </span>
                      )}
                    </span>
                    <span className="block text-[12px] text-[var(--tc-ink-soft)] truncate">
                      {buildCursoLabel(a.ensenanzaCurso, a.especialidad) || "—"}
                      {tieneEmail ? <span className="text-[var(--tc-primary)]"> · {a.email}</span> : null}
                    </span>
                  </span>
                  <span className="shrink-0 mt-0.5">
                    {enviadoEl ? (
                      <span
                        title={`Horario enviado el ${new Date(enviadoEl).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}`}
                        className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)] border-[var(--tc-success-border)]"
                      >
                        Enviado {fmt(enviadoEl)}
                      </span>
                    ) : tieneEmail ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border-[var(--tc-info-border)]">
                        Pendiente
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)] border-[var(--tc-warn-border)]">
                        Sin email
                      </span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
          {visibles.length === 0 && (
            <li className="text-sm text-[var(--tc-ink-mute)] text-center mt-8">Nadie cumple este filtro.</li>
          )}
        </ul>
      </div>

      {/* ── Panel de envío ───────────────────────────────────────────────── */}
      <aside aria-label="Envío por email" className="w-80 shrink-0 overflow-y-auto bg-[var(--tc-bg)] p-4 space-y-4">
        {historico && (
          <div className="rounded-lg border border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)] px-3 py-2.5 text-[12px] text-[var(--tc-warn-ink)] space-y-2">
            <p className="flex items-start gap-1.5">
              <History className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Estás viendo un horario histórico. Los envíos deben hacerse sobre la carga actual.
            </p>
            <button
              type="button"
              onClick={onVolverActual}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-700"
            >
              <RotateCcw className="w-3 h-3" /> Volver a la carga actual
            </button>
          </div>
        )}

        <section className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--tc-ink)] flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-[var(--tc-primary)]" /> Envío por email
          </h3>
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-[var(--tc-ink)]">{elegidos.length}</span>
            <span className="text-sm text-[var(--tc-ink-soft)]">
              {elegidos.length === 1 ? "alumno marcado" : "alumnos marcados"}
            </span>
            {elegidos.length > 0 && (
              <button
                type="button"
                onClick={() => onCambiarSeleccion(new Set())}
                title="Quitar todas las marcas"
                className="ml-auto inline-flex items-center gap-1 text-[12px] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]"
              >
                <X className="w-3 h-3" /> Quitar
              </button>
            )}
          </p>
          {elegidosSinEmail > 0 && (
            <p className="text-[12px] text-[var(--tc-warn-ink)]">
              {elegidosSinEmail} sin email: no recibirán nada.
            </p>
          )}

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-[var(--tc-ink-soft)]">Marcar de una vez</p>
            <button
              type="button"
              onClick={() => onCambiarSeleccion(new Set(pendientes.map((a) => a.clave)))}
              disabled={pendientes.length === 0}
              title="Marca a quienes aún no han recibido el horario y ya tienen email"
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--tc-primary)]" />
              Pendientes con email
              <span className="ml-auto tabular-nums text-[var(--tc-ink-mute)]">{pendientes.length}</span>
            </button>
            <button
              type="button"
              onClick={() => onCambiarSeleccion(new Set(nuevosSinEnviar.map((a) => a.clave)))}
              disabled={nuevosSinEnviar.length === 0}
              title="Marca a los alumnos nuevos (sustituciones) que aún no han recibido el horario"
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
            >
              <ListChecks className="w-3.5 h-3.5 text-orange-600" />
              Nuevos sin enviar
              <span className="ml-auto tabular-nums text-[var(--tc-ink-mute)]">{nuevosSinEnviar.length}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-[var(--tc-ink-soft)]">Formato del horario</p>
            <SelectorFormato formato={formato} onCambiar={onCambiarFormato} />
          </div>

          <button
            type="button"
            onClick={() => onEnviar(elegidos.map((a) => a.clave))}
            disabled={elegidosConEmail.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[var(--tc-primary)] text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
            {elegidosConEmail.length === 0
              ? "Marca a quién enviar"
              : `Enviar a ${elegidosConEmail.length} ${elegidosConEmail.length === 1 ? "alumno" : "alumnos"}`}
          </button>
          <button
            type="button"
            onClick={() => onEnviar(conEmail.map((a) => a.clave))}
            disabled={conEmail.length === 0}
            title="Envía el horario a todo el alumnado con email, ya lo haya recibido o no"
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[13px] text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
          >
            Enviar a todos con email ({conEmail.length})
          </button>
          <p className="text-[11px] leading-snug text-[var(--tc-ink-mute)]">
            Antes de enviar se abre una ventana para elegir los adjuntos y confirmar. Las plazas fantasma y el alumnado sin
            email nunca reciben correo.
          </p>
          {error && (
            <p className="text-[12px] text-[var(--tc-warn-ink)] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {error}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-[var(--tc-ink)]">Cobertura</h3>
          <p className="text-[13px] text-[var(--tc-ink-soft)]">
            <strong className="text-[var(--tc-ink)] tabular-nums">{cobertura.recibidos}</strong> de{" "}
            <strong className="text-[var(--tc-ink)] tabular-nums">{cobertura.total}</strong> matrículas tienen su
            horario enviado.
          </p>
          <button
            type="button"
            onClick={onVerCobertura}
            className="text-[12px] font-medium text-[var(--tc-primary)] hover:underline"
          >
            Ver quién falta
          </button>
        </section>
      </aside>
    </div>
  );
}
