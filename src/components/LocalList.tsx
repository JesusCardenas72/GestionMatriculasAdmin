import { useEffect, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  AlertTriangle,
  HardDrive,
  Inbox,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import type { MatriculaLocal } from "../api/types";
import { estaEnEspera } from "../utils/ampliacionEnEspera";
import type { PagosFraccionados } from "../utils/pagosFraccionados";
import {
  compararOrden,
  cumpleFiltrosLocal,
  datosOrdenMatricula,
  type EstadoSustitucion as SustitucionEstado,
} from "../utils/filtrosLocal";
import { BarraFiltrosLocal, useFiltrosLocal } from "./FiltrosLocal";
import BloqueAmpliacion from "./BloqueAmpliacion";

const SIN_PAGOS: PagosFraccionados = {};


// Etiquetas y colores del ciclo de sustitución (alineados con la pestaña Temporales:
// Pendiente=naranja, Vinculado=azul, Sustituido=gris; «Sin Estado»=gris neutro para
// el alumnado matriculado antes de que arrancara el sistema de Alumnado Fantasma).
const SUST_BADGE: Record<SustitucionEstado, { label: string; full: string; compact: string }> = {
  pendiente: { label: "Pendiente", full: "bg-orange-100 text-orange-700 border-orange-200", compact: "bg-orange-100 text-orange-700" },
  vinculado: { label: "Vinculado", full: "bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border-[var(--tc-info-border)]", compact: "bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)]" },
  sustituido: { label: "Sustituido", full: "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]", compact: "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]" },
  sinEstado: { label: "Sin Estado", full: "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]", compact: "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]" },
};

function SustitucionBadge({ estado, compact }: { estado: SustitucionEstado; compact?: boolean }) {
  const s = SUST_BADGE[estado];
  if (compact) {
    return (
      <span className={"shrink-0 px-1 py-px rounded text-[10px] font-semibold " + s.compact}>
        {s.label}
      </span>
    );
  }
  return (
    <span className={"shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold border " + s.full}>
      {s.label}
    </span>
  );
}


type GroupedItem =
  | { type: "single"; matricula: MatriculaLocal }
  | {
      type: "pair";
      ampliacion: MatriculaLocal;
      original: MatriculaLocal;
    };

function groupPairs(data: MatriculaLocal[]): GroupedItem[] {
  const used = new Set<string>();
  const result: GroupedItem[] = [];
  for (const m of data) {
    if (used.has(m.localId)) continue;
    if (m.ampliacion) {
      const original = data.find(
        (o) =>
          !o.ampliacion &&
          o.origenRowId === m.origenRowId &&
          o.localId !== m.localId,
      );
      if (original) {
        result.push({ type: "pair", ampliacion: m, original });
        used.add(m.localId);
        used.add(original.localId);
        continue;
      }
    }
    if (m.ampliada && !m.ampliacion) {
      const amp = data.find(
        (a) =>
          a.ampliacion &&
          a.origenRowId === m.origenRowId &&
          a.localId !== m.localId,
      );
      if (amp && !used.has(amp.localId)) {
        result.push({ type: "pair", ampliacion: amp, original: m });
        used.add(m.localId);
        used.add(amp.localId);
        continue;
      }
    }
    result.push({ type: "single", matricula: m });
    used.add(m.localId);
  }
  return result;
}

// ── Tarjeta individual (single) ───────────────────────────────────────────────

function renderCardContent(m: MatriculaLocal, selected: boolean, sustEstado: SustitucionEstado | null, discrepancia = false) {
  const numero = m.nOrden != null ? String(m._nOrdenDisplay ?? m.nOrden) : null;
  const digits = numero ? numero.length : 1;
  const fontSize = digits >= 3 ? 28 : digits === 2 ? 36 : 40;
  const minWidth = digits >= 3 ? 52 : digits === 2 ? 44 : 28;
  return (
    <div className="flex items-center gap-3.5 w-full min-w-0">
      <div className="shrink-0 flex flex-col items-center" style={{ minWidth }}>
        <div
          className="font-display text-center leading-none tabular-nums"
          style={{
            fontSize,
            letterSpacing: -2,
            color: selected ? "var(--tc-primary)" : "var(--tc-ink-mute)",
            opacity: selected ? 1 : 0.5,
          }}
        >
          {numero ? numero.padStart(2, "0") : "—"}
        </div>
        <div
          className="text-center font-bold uppercase"
          style={{ fontSize: 10, letterSpacing: 0.5, marginTop: 2, color: selected ? "var(--tc-primary)" : "var(--tc-ink-mute)", opacity: selected ? 1 : 0.5 }}
        >
          {m.cursoEscolar ?? "—"}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 min-w-0 mb-1">
          <span
            className={
              "flex-1 min-w-0 truncate text-[13px] " +
              (m.anulacion
                ? "line-through text-[var(--tc-ink-mute)]"
                : selected
                  ? "text-[var(--tc-primary-dark)]"
                  : "text-[var(--tc-ink)]")
            }
            style={{ fontWeight: 700, letterSpacing: -0.1 }}
          >
            {m.nombre} {m.apellidos}
          </span>
          {m._pendienteSubida && !m.esTemporal && (
            <span title="Pendiente de subir" className="shrink-0 flex items-center gap-0.5 text-[11px] font-medium" style={{ color: "var(--tc-warn-ink)" }}>
              <Upload className="w-3 h-3" />
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="shrink-0 rounded-md font-bold"
            style={{ padding: "2px 8px", fontSize: 12, background: "var(--tc-card)", color: selected ? "var(--tc-primary-dark)" : "var(--tc-ink-soft)", letterSpacing: 0.2 }}
          >
            {m.ensenanzaCurso}
          </span>
          {m.especialidad && (
            <span className="text-xs text-[var(--tc-ink-mute)] truncate">{m.especialidad}</span>
          )}
          {m.esTemporal && (
            <span className={
              "shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold border " +
              (m.temporalEstado === "sustituido"
                ? "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]"
                : "bg-orange-100 text-orange-700 border-orange-200")
            }>
              {m.temporalEstado === "sustituido" ? "SUSTITUIDO" : "FANTASMA"}
            </span>
          )}
          {sustEstado && sustEstado !== "sinEstado" && !m.esTemporal && <SustitucionBadge estado={sustEstado} />}
          {discrepancia && (
            <span
              className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-bg)" }}
              title="El nombre del alumno fantasma no coincide con el de la matrícula real vinculada."
            >
              <AlertTriangle className="w-3 h-3" />
              DISCREPANCIA
            </span>
          )}
          {m.repetidor && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)] border border-[var(--tc-danger-border)]">REPETIDOR</span>
          )}
          {m._fueEditado && !m._pendienteSubida && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-600 border border-purple-200">EDITADO</span>
          )}
          {m.anulacion && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)] border border-[var(--tc-danger-border)]">ANULADA</span>
          )}
          {m.ampliacion && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold border" style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-bg)" }}>
              AMPLIACIÓN
            </span>
          )}
          {estaEnEspera(m) && (
            <span
              className="shrink-0 px-1.5 py-0.5 rounded-full text-[11px] font-bold border"
              style={{ background: "var(--tc-card)", color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-ink)" }}
              title={`Ampliación a ${m.ampliacionEnEspera!.cursoDestino} autorizada: esperando su matrícula del formulario web`}
            >
              AMPL. EN ESPERA → {m.ampliacionEnEspera!.cursoDestino}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface SingleRowProps {
  m: MatriculaLocal;
  isSelected: boolean;
  onSelect: (m: MatriculaLocal) => void;
  nuevoEstadoPorId: Map<string, SustitucionEstado>;
  discrepanciaPorId: Set<string>;
}

function SingleRow({ m, isSelected, onSelect, nuevoEstadoPorId, discrepanciaPorId }: SingleRowProps) {
  const sustEstado = nuevoEstadoPorId.get(m.localId) ?? null;
  const discrepancia = discrepanciaPorId.has(m.localId);
  return (
    <button
      onClick={() => onSelect(m)}
      className={"local-row w-full text-left cursor-pointer border-none" + (m.anulacion ? " opacity-50" : "")}
      data-selected={isSelected ? "true" : undefined}
      style={{
        padding: isSelected ? "8px 14px" : undefined,
        background: isSelected ? "var(--tc-primary-tint)" : undefined,
        boxShadow: isSelected ? "inset 3px 0 0 var(--tc-primary)" : undefined,
        display: "block",
      }}
    >
      {/* Compact strip */}
      <div className="loc-compact">
        <div className="flex items-center gap-1.5 min-w-0" style={{ height: 22 }}>
          <span className="shrink-0 tabular-nums font-bold" style={{ fontSize: 12, letterSpacing: -0.5, minWidth: 18, color: "var(--tc-ink-mute)" }}>
            {m.nOrden != null ? String(m._nOrdenDisplay ?? m.nOrden).padStart(2, "0") : "—"}
          </span>
          <span className={"flex-1 min-w-0 truncate text-[12px] font-semibold " + (m.anulacion ? "line-through text-[var(--tc-ink-mute)]" : "text-[var(--tc-ink)]")}>
            {m.nombre} {m.apellidos}
          </span>
          {m.anulacion && (
            <span className="shrink-0 px-1 py-px rounded text-[10px] font-semibold bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)]">Anul.</span>
          )}
          {m.esTemporal && (
            <span className={
              "shrink-0 px-1 py-px rounded text-[10px] font-semibold " +
              (m.temporalEstado === "sustituido" ? "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]" : "bg-orange-100 text-orange-700")
            }>
              {m.temporalEstado === "sustituido" ? "Sust." : "Fant."}
            </span>
          )}
          {sustEstado && sustEstado !== "sinEstado" && !m.esTemporal && <SustitucionBadge estado={sustEstado} compact />}
          {discrepancia && (
            <span
              className="shrink-0 inline-flex items-center gap-0.5 px-1 py-px rounded text-[10px] font-bold"
              style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)" }}
              title="El nombre del alumno fantasma no coincide con el de la matrícula real vinculada."
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              Discr.
            </span>
          )}
          {m.ampliacion && (
            <span className="shrink-0 px-1 py-px rounded text-[10px] font-semibold" style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)" }}>Amp.</span>
          )}
          {estaEnEspera(m) && (
            <span
              className="shrink-0 px-1 py-px rounded text-[10px] font-semibold border"
              style={{ color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-ink)" }}
              title={`Ampliación a ${m.ampliacionEnEspera!.cursoDestino} autorizada: esperando su matrícula del formulario web`}
            >
              Espera {m.ampliacionEnEspera!.cursoDestino}
            </span>
          )}
          {m.repetidor && (
            <span className="shrink-0 px-1 py-px rounded text-[10px] font-bold bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)]">REP</span>
          )}
          {m._fueEditado && !m._pendienteSubida && (
            <span className="shrink-0 px-1 py-px rounded text-[10px] font-bold bg-purple-100 text-purple-600">ED</span>
          )}
          {m._pendienteSubida && !m.esTemporal && <Upload className="w-3 h-3 shrink-0 text-[var(--tc-warn-ink)]" />}
          {m.ensenanzaCurso && (
            <span className="shrink-0 text-[11px] text-[var(--tc-ink-mute)]">{m.ensenanzaCurso}</span>
          )}
        </div>
      </div>

      {/* Full content */}
      <div className="loc-expanded">
        {renderCardContent(m, isSelected, sustEstado, discrepancia)}
      </div>
    </button>
  );
}

// ── Bloque ampliación + original ──────────────────────────────────────────────
// Arriba la ampliación (en vigor) y debajo, sangrada, la original. Cada una se
// puede abrir por separado.

interface PairRowProps {
  ampliacion: MatriculaLocal;
  original: MatriculaLocal;
  selectedId: string | null;
  onSelect: (m: MatriculaLocal) => void;
  nuevoEstadoPorId: Map<string, SustitucionEstado>;
  discrepanciaPorId: Set<string>;
}

function PairRow({ ampliacion, original, selectedId, onSelect, nuevoEstadoPorId, discrepanciaPorId }: PairRowProps) {
  return (
    <BloqueAmpliacion
      ampliacion={
        <SingleRow
          m={ampliacion}
          isSelected={ampliacion.localId === selectedId}
          onSelect={onSelect}
          nuevoEstadoPorId={nuevoEstadoPorId}
          discrepanciaPorId={discrepanciaPorId}
        />
      }
      original={
        <SingleRow
          m={original}
          isSelected={original.localId === selectedId}
          onSelect={onSelect}
          nuevoEstadoPorId={nuevoEstadoPorId}
          discrepanciaPorId={discrepanciaPorId}
        />
      }
    />
  );
}

// ── Lista principal ───────────────────────────────────────────────────────────

interface Props {
  data: MatriculaLocal[];
  isLoading: boolean;
  isSyncing: boolean;
  selectedId: string | null;
  onSelect: (m: MatriculaLocal) => void;
  onRefresh: () => void;
  /** Curso escolar activo: para leer la «Fecha programada» del Asistente de Alumnos Fantasmas. */
  curso: string;
  /** Marcas del 2.º pago de los de pago fraccionado (filtro «2.º pago»). */
  pagos?: PagosFraccionados;
}

export default function LocalList({
  data,
  isLoading,
  isSyncing,
  selectedId,
  onSelect,
  onRefresh,
  curso,
  pagos = SIN_PAGOS,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const filtrosLocal = useFiltrosLocal({ matriculas: data, curso, pagos });
  const { filtros, ctx } = filtrosLocal;
  const nuevoEstadoPorId = ctx.estadoSustitucion;
  const discrepanciaPorId = ctx.discrepancias;

  const filtered = useMemo(
    () =>
      data
        .filter((m) => cumpleFiltrosLocal(m, filtros, ctx))
        .sort((a, b) => compararOrden(datosOrdenMatricula(a), datosOrdenMatricula(b), filtros.orden)),
    [data, filtros, ctx],
  );

  const grouped = useMemo(() => groupPairs(filtered), [filtered]);

  const rowVirtualizer = useVirtualizer({
    count: grouped.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => {
      const item = grouped[index];
      if (!item) return 30;
      if (item.type === "pair") {
        // bloque: ampliación + rótulo + original
        const alto = (m: MatriculaLocal) => (m.localId === selectedId ? 88 : 30);
        return alto(item.ampliacion) + alto(item.original) + 26;
      }
      const m = item.matricula;
      const isSelected = m.localId === selectedId;
      return isSelected ? 88 : 30;
    },
    overscan: 8,
    measureElement: (el) => el.getBoundingClientRect().height,
  });

  // Ref estable para el virtualizador, evita que sea dependencia del efecto
  const virtualizerRef = useRef(rowVirtualizer);
  virtualizerRef.current = rowVirtualizer;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();

      // Orden de la pantalla: en un bloque, la ampliación y luego su original.
      const orden = grouped.flatMap((g) =>
        g.type === "single" ? [g.matricula] : [g.ampliacion, g.original],
      );
      if (orden.length === 0) return;

      const currentIndex = selectedId
        ? orden.findIndex((m) => m.localId === selectedId)
        : -1;

      let nextIndex: number;
      if (currentIndex === -1) {
        nextIndex = 0;
      } else {
        nextIndex =
          e.key === "ArrowDown"
            ? Math.min(currentIndex + 1, orden.length - 1)
            : Math.max(currentIndex - 1, 0);
        if (nextIndex === currentIndex) return;
      }

      const nextItem = orden[nextIndex];
      onSelect(nextItem);

      const groupIndex = grouped.findIndex((g) =>
        g.type === "single"
          ? g.matricula.localId === nextItem.localId
          : g.ampliacion.localId === nextItem.localId || g.original.localId === nextItem.localId,
      );
      if (groupIndex >= 0) {
        virtualizerRef.current.scrollToIndex(groupIndex, { align: "auto" });
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [filtered, grouped, selectedId, onSelect]);


  return (
    <div className="flex flex-col h-full">

      {/* ── Cabecera del panel ─────────────────────────────────────────────── */}
      <div className="px-4 pt-4 pb-3 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-[var(--tc-primary-tint)] border border-[var(--tc-primary-border)] flex items-center justify-center shadow-sm shrink-0">
          <HardDrive className="w-3.5 h-3.5 text-[var(--tc-primary)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-[var(--tc-ink)]">Matrículas Locales</span>
            {!isLoading && (
              <span className="text-[12px] text-[var(--tc-ink-mute)] tabular-nums">
                {filtered.length !== data.length
                  ? `${filtered.length} / ${data.length}`
                  : data.length}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onRefresh}
          disabled={isSyncing || isLoading}
          title="Refrescar"
          className="p-1.5 rounded-lg text-[var(--tc-ink-soft)] hover:bg-[var(--tc-primary-tint)] disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw className={"w-3.5 h-3.5 " + (isSyncing ? "animate-spin text-[var(--tc-primary)]" : "")} />
        </button>
      </div>

      <div className="px-4 pb-3 border-b border-[var(--tc-border)] flex flex-col gap-2.5">

        <BarraFiltrosLocal estado={filtrosLocal} />

        {isSyncing && (
          <p className="text-xs text-[var(--tc-primary)] flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" /> Descargando nuevas tramitadas...
          </p>
        )}
      </div>

      {/* ── Lista virtualizada ──────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto"
        style={{ overflowX: "clip", overflowClipMargin: 20 }}
      >
        {isLoading && (
          <div className="p-6 flex items-center gap-2 text-[var(--tc-ink-soft)] text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando...
          </div>
        )}
        {!isLoading && filtered.length === 0 && (
          <div className="p-8 flex flex-col items-center gap-2 text-[var(--tc-ink-mute)] text-sm">
            <div className="w-10 h-10 rounded-xl bg-[var(--tc-primary-tint)] border border-[var(--tc-primary-border)] flex items-center justify-center mb-1">
              <Inbox className="w-5 h-5 text-[var(--tc-primary)]" style={{ opacity: 0.5 }} />
            </div>
            Sin matrículas locales
          </div>
        )}

        {!isLoading && grouped.length > 0 && (
          <div
            style={{
              height: rowVirtualizer.getTotalSize(),
              width: "100%",
              position: "relative",
            }}
            className="px-2 py-1"
          >
            {rowVirtualizer.getVirtualItems().map((vRow) => {
              const item = grouped[vRow.index];
              if (!item) return null;

              if (item.type === "pair") {
                return (
                  <div
                    key={`pair-${item.ampliacion.localId}`}
                    data-index={vRow.index}
                    ref={rowVirtualizer.measureElement}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${vRow.start}px)`,
                      zIndex: 10,
                    }}
                  >
                    <PairRow
                      ampliacion={item.ampliacion}
                      original={item.original}
                      selectedId={selectedId}
                      onSelect={onSelect}
                      nuevoEstadoPorId={nuevoEstadoPorId}
                      discrepanciaPorId={discrepanciaPorId}
                    />
                  </div>
                );
              }

              const m = item.matricula;
              const isSelected = m.localId === selectedId;
              return (
                <div
                  key={m.localId}
                  data-index={vRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${vRow.start}px)`,
                    zIndex: isSelected ? 2 : 0,
                  }}
                >
                  <SingleRow
                    m={m}
                    isSelected={isSelected}
                    onSelect={onSelect}
                    nuevoEstadoPorId={nuevoEstadoPorId}
                    discrepanciaPorId={discrepanciaPorId}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
