import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  AlertTriangle,
  Ban,
  ChevronDown,
  ChevronUp,
  Ghost,
  HardDrive,
  Inbox,
  Loader2,
  RefreshCw,
  Repeat,
  Search,
  Upload,
  X,
  Euro,
  Wallet,
} from "lucide-react";
import type { MatriculaLocal } from "../api/types";
import { nombresTemporalRealCoinciden } from "../utils/temporales";
import { estaEnEspera } from "../utils/ampliacionEnEspera";
import {
  categoriaFormaPago,
  situacionSegundoPago,
  type CategoriaFormaPago,
  type PagosFraccionados,
} from "../utils/pagosFraccionados";
import BloqueAmpliacion from "./BloqueAmpliacion";

type SortField = "nOrden" | "nombre" | "ensenanza" | "especialidad";
type SortDir = "asc" | "desc";
type RepetidorFilter = "all" | "repetidor" | "noRepetidor";
type FantasmaFilter = "no" | "si" | "todo";
type AnulacionFilter = "all" | "anuladas" | "noAnuladas";
/** 2.º pago (pago fraccionado): «all» (desactivado) › pendientes › pagados. */
type SegundoPagoFilter = "all" | "pendiente" | "pagado";
const SIN_PAGOS: PagosFraccionados = {};
/** Filtro de forma de pago: cada clic pasa a la siguiente y vuelve a «todas». */
const CICLO_FORMA_PAGO: (CategoriaFormaPago | "all")[] = ["all", "unico", "solicitaBeca", "becado", "fraccionado"];
const ETIQUETA_FORMA_PAGO: Record<CategoriaFormaPago | "all", string> = {
  all: "F. pago",
  unico: "Pago total",
  solicitaBeca: "Sol. beca",
  becado: "Becado",
  fraccionado: "Fraccionado",
};
type SustitucionFilter = "all" | "pendiente" | "vinculado" | "sustituido" | "sinEstado" | "discrepancia";

type SustitucionEstado = "pendiente" | "vinculado" | "sustituido" | "sinEstado";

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

const SORT_BUTTONS: { field: SortField; label: string }[] = [
  { field: "nombre", label: "Nombre" },
  { field: "nOrden", label: "NºOrden" },
  { field: "especialidad", label: "Especialidad" },
  { field: "ensenanza", label: "Curso" },
];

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
  const [q, setQ] = useState("");
  const [filterEnsenanza, setFilterEnsenanza] = useState("");
  const [filterEspecialidad, setFilterEspecialidad] = useState("");
  const [filterRepetidor, setFilterRepetidor] = useState<RepetidorFilter>("all");
  const [filterFantasma, setFilterFantasma] = useState<FantasmaFilter>("no");
  const [filterSustitucion, setFilterSustitucion] = useState<SustitucionFilter>("all");
  // 2Espec: solo alumnos con el mismo nombre y dos instrumentos (dos especialidades).
  const [filter2Espec, setFilter2Espec] = useState(false);
  // Amplia.: solo matrículas con ampliación (la original ampliada y la ampliación).
  const [filterAmpliacion, setFilterAmpliacion] = useState(false);
  // Anulación: «all» (desactivado) › solo anuladas › solo no anuladas.
  const [filterAnulacion, setFilterAnulacion] = useState<AnulacionFilter>("all");
  const [filterSegundoPago, setFilterSegundoPago] = useState<SegundoPagoFilter>("all");
  const [filterFormaPago, setFilterFormaPago] = useState<CategoriaFormaPago | "all">("all");
  const [sort, setSort] = useState<{ field: SortField | null; dir: SortDir }>({
    field: null,
    dir: "desc",
  });
  // Fecha «desde» del Asistente de Alumnos Fantasmas (YYYY-MM-DD): a partir de
  // ella, las matrículas reales se consideran «nuevo alumnado».
  const [fechaCorte, setFechaCorte] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const cfg = await window.adminAPI.temporales.getConfig(curso);
        if (!cancelado) setFechaCorte(cfg.selectorDesde ?? cfg.fechaProgramada ?? null);
      } catch {
        if (!cancelado) setFechaCorte(null);
      }
    })();
    return () => { cancelado = true; };
  }, [curso, data]);

  const { ensenanzas, especialidades } = useMemo(() => {
    const ensenanzas = [...new Set(data.map((m) => m.ensenanzaCurso).filter(Boolean))].sort();
    const especialidades = [
      ...new Set(
        data
          .filter((m) => !filterEnsenanza || m.ensenanzaCurso === filterEnsenanza)
          .map((m) => m.especialidad)
          .filter((e): e is string => !!e),
      ),
    ].sort();
    return { ensenanzas, especialidades };
  }, [data, filterEnsenanza]);

  // Estado del ciclo de sustitución por registro (refleja la pestaña Temporales):
  //  · "pendiente"  → alumno temporal aún sin matrícula real vinculada.
  //  · "vinculado"  → matrícula real ligada a un temporal pendiente (sustitución no ejecutada).
  //  · "sustituido" → matrícula real cuyo temporal ya se sustituyó (o se eliminó tras la fusión).
  //  · "sinEstado"  → alumnado real matriculado ANTES de la fecha de corte del Asistente
  //                   (Paso 1, vía `createdon`): predatan el sistema de Alumnado Fantasma,
  //                   por lo que no tienen ninguno de los estados del ciclo de sustitución.
  // Los temporales vinculados/sustituidos no se clasifican: su estado lo representa la
  // matrícula real correspondiente (y la tarjeta del temporal ya muestra «FANTASMA»/«SUSTITUIDO»).
  const nuevoEstadoPorId = useMemo(() => {
    const map = new Map<string, SustitucionEstado>();

    const fantasmaPorId = new Map<string, MatriculaLocal>();
    const realPorTemporalId = new Map<string, MatriculaLocal>();
    for (const m of data) {
      if (m.esTemporal) fantasmaPorId.set(m.localId, m);
      else if (m.sustituyeATemporalId) realPorTemporalId.set(m.sustituyeATemporalId, m);
    }

    // Temporales: "pendiente" solo si sigue pendiente y ninguna matrícula real lo vincula.
    for (const m of data) {
      if (!m.esTemporal || m.temporalEstado === "sustituido") continue;
      if (!realPorTemporalId.has(m.localId)) map.set(m.localId, "pendiente");
    }

    // Matrículas reales.
    for (const m of data) {
      if (m.esTemporal) continue;
      if (m.sustituyeATemporalId) {
        const t = fantasmaPorId.get(m.sustituyeATemporalId);
        const sustituido = !t || t.temporalEstado === "sustituido";
        map.set(m.localId, sustituido ? "sustituido" : "vinculado");
        continue;
      }
      // Sin vínculo: "Sin Estado" para el alumnado matriculado ANTES de la fecha de
      // corte del Asistente (predatan el sistema de Alumnado Fantasma).
      if (!fechaCorte) continue;
      const recibida = (m.createdon ?? "").slice(0, 10);
      if (!recibida || recibida >= fechaCorte) continue;
      map.set(m.localId, "sinEstado");
    }
    return map;
  }, [data, fechaCorte]);

  // localIds (tanto del fantasma como de la matrícula real) cuyos nombres no
  // coinciden en una pareja vinculada/sustituida: posible emparejamiento erróneo.
  const discrepanciaPorId = useMemo(() => {
    const set = new Set<string>();
    const fantasmaPorId = new Map<string, MatriculaLocal>();
    for (const m of data) if (m.esTemporal) fantasmaPorId.set(m.localId, m);
    for (const m of data) {
      if (m.esTemporal || !m.sustituyeATemporalId) continue;
      if (m.discrepanciaRevisada) continue; // ya revisada manualmente: no se avisa
      const t = fantasmaPorId.get(m.sustituyeATemporalId);
      if (t && !nombresTemporalRealCoinciden(t, m)) {
        set.add(m.localId);
        set.add(t.localId);
      }
    }
    return set;
  }, [data]);

  // Nombres (apellidos + nombre) que aparecen con exactamente dos instrumentos
  // (especialidades) distintos entre el alumnado real (no temporal).
  const nombresDosEspec = useMemo(() => {
    const especPorNombre = new Map<string, Set<string>>();
    for (const m of data) {
      if (m.esTemporal) continue;
      const esp = (m.especialidad ?? "").trim();
      if (!esp) continue;
      const k = `${m.apellidos ?? ""} ${m.nombre ?? ""}`.trim().toLowerCase();
      let set = especPorNombre.get(k);
      if (!set) { set = new Set(); especPorNombre.set(k, set); }
      set.add(esp);
    }
    return new Set(
      [...especPorNombre].filter(([, esps]) => esps.size === 2).map(([k]) => k),
    );
  }, [data]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const result = data.filter((m) => {
      if (filterEnsenanza && m.ensenanzaCurso !== filterEnsenanza) return false;
      if (filterEspecialidad && m.especialidad !== filterEspecialidad) return false;
      if (filterRepetidor === "repetidor" && !m.repetidor) return false;
      if (filterRepetidor === "noRepetidor" && m.repetidor) return false;
      if (filterFantasma === "no" && m.esTemporal) return false;
      if (filterFantasma === "si" && !m.esTemporal) return false;
      if (filterAnulacion === "anuladas" && !m.anulacion) return false;
      if (filterAnulacion === "noAnuladas" && m.anulacion) return false;
      if (filterSustitucion === "discrepancia") {
        if (!discrepanciaPorId.has(m.localId)) return false;
      } else if (filterSustitucion !== "all") {
        const est = nuevoEstadoPorId.get(m.localId) ?? null;
        if (est !== filterSustitucion) return false;
      }
      if (filter2Espec && !nombresDosEspec.has(`${m.apellidos ?? ""} ${m.nombre ?? ""}`.trim().toLowerCase()))
        return false;
      if (filterAmpliacion && !m.ampliacion && !m.ampliada) return false;
      if (filterSegundoPago !== "all" && situacionSegundoPago(m, pagos) !== filterSegundoPago) return false;
      if (filterFormaPago !== "all" && categoriaFormaPago(m.formaPago) !== filterFormaPago) return false;
      if (needle && !`${m.nombre} ${m.apellidos} ${m.dni}`.toLowerCase().includes(needle))
        return false;
      return true;
    });

    const activeField = sort.field ?? "nOrden";
    const dir = sort.dir;
    const sign = dir === "asc" ? 1 : -1;

    return result.sort((a, b) => {
      switch (activeField) {
        case "nOrden":
          return sign * ((a.nOrden ?? Infinity) - (b.nOrden ?? Infinity));
        case "nombre":
          return sign * `${a.apellidos} ${a.nombre}`.localeCompare(`${b.apellidos} ${b.nombre}`);
        case "ensenanza":
          return sign * a.ensenanzaCurso.localeCompare(b.ensenanzaCurso);
        case "especialidad":
          return sign * (a.especialidad ?? "").localeCompare(b.especialidad ?? "");
        default:
          return sign * ((a.nOrden ?? Infinity) - (b.nOrden ?? Infinity));
      }
    });
  }, [data, q, filterEnsenanza, filterEspecialidad, filterRepetidor, filterFantasma, filterSustitucion, filter2Espec, filterAmpliacion, filterAnulacion, filterSegundoPago, filterFormaPago, pagos, nombresDosEspec, nuevoEstadoPorId, discrepanciaPorId, sort]);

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

  function handleEnsenanzaChange(val: string) {
    setFilterEnsenanza(val);
    setFilterEspecialidad("");
  }

  function handleSortClick(field: SortField) {
    setSort((prev) => {
      if (prev.field !== field) return { field, dir: "asc" };
      if (prev.dir === "asc") return { field, dir: "desc" };
      return { field: null, dir: "desc" };
    });
  }

  function handleRepetidorClick() {
    setFilterRepetidor((prev) => {
      if (prev === "all") return "repetidor";
      if (prev === "repetidor") return "noRepetidor";
      return "all";
    });
  }

  function handleFantasmaClick() {
    setFilterFantasma((prev) => {
      if (prev === "no") return "si";
      if (prev === "si") return "todo";
      return "no";
    });
  }

  function handleAnulacionClick() {
    setFilterAnulacion((prev) => {
      if (prev === "all") return "anuladas";
      if (prev === "anuladas") return "noAnuladas";
      return "all";
    });
  }

  // Cuántos de pago fraccionado han hecho ya el 2.º pago y cuántos no.
  const cuentaSegundoPago = useMemo(() => {
    let pendiente = 0;
    let pagado = 0;
    for (const m of data) {
      const s = situacionSegundoPago(m, pagos);
      if (s === "pendiente") pendiente++;
      else if (s === "pagado") pagado++;
    }
    return { pendiente, pagado };
  }, [data, pagos]);

  // Cuántas matrículas hay de cada forma de pago (sin temporales).
  const cuentaFormaPago = useMemo(() => {
    const c: Record<CategoriaFormaPago, number> = { unico: 0, solicitaBeca: 0, becado: 0, fraccionado: 0 };
    for (const m of data) {
      if (m.esTemporal) continue;
      const cat = categoriaFormaPago(m.formaPago);
      if (cat) c[cat]++;
    }
    return c;
  }, [data]);

  function handleFormaPagoClick() {
    setFilterFormaPago((prev) => CICLO_FORMA_PAGO[(CICLO_FORMA_PAGO.indexOf(prev) + 1) % CICLO_FORMA_PAGO.length]);
  }

  function handleSegundoPagoClick() {
    setFilterSegundoPago((prev) => (prev === "all" ? "pendiente" : prev === "pendiente" ? "pagado" : "all"));
  }

  function handleSustitucionClick() {
    setFilterSustitucion((prev) => {
      if (prev === "all") return "pendiente";
      if (prev === "pendiente") return "vinculado";
      if (prev === "vinculado") return "sustituido";
      if (prev === "sustituido") return "sinEstado";
      if (prev === "sinEstado") return "discrepancia";
      return "all";
    });
  }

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

        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tc-ink-mute)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar alumno..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-[var(--tc-bg)] border border-[var(--tc-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] placeholder:text-[var(--tc-ink-mute)]"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--tc-primary-tint)]"
                title="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" style={{ color: "var(--tc-ink-mute)" }} />
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <select
            value={filterEnsenanza}
            onChange={(e) => handleEnsenanzaChange(e.target.value)}
            className={
              "flex-1 text-xs py-1.5 px-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] " +
              (filterEnsenanza
                ? "border-[var(--tc-primary-border)] bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] font-medium"
                : "border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)]")
            }
          >
            <option value="">Curso: Todos</option>
            {ensenanzas.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>

          <select
            value={filterEspecialidad}
            onChange={(e) => setFilterEspecialidad(e.target.value)}
            disabled={especialidades.length === 0}
            className={
              "flex-1 text-xs py-1.5 px-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] disabled:opacity-40 " +
              (filterEspecialidad
                ? "border-[var(--tc-primary-border)] bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] font-medium"
                : "border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)]")
            }
          >
            <option value="">Especialidad</option>
            {especialidades.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>

        <div className="bg-[var(--tc-bg-panel)] rounded-full p-1 flex items-center gap-0.5 flex-wrap border border-[var(--tc-border-soft)]">
          {SORT_BUTTONS.map(({ field, label }) => {
            const active = sort.field === field;
            return (
              <button
                key={field}
                onClick={() => handleSortClick(field)}
                className={
                  "flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
                  (active
                    ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                    : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
                }
              >
                {label}
                {active && sort.dir === "asc" && <ChevronUp className="w-3 h-3" />}
                {active && sort.dir === "desc" && <ChevronDown className="w-3 h-3" />}
              </button>
            );
          })}
          <button
            onClick={handleRepetidorClick}
            title="Filtrar por repetidor"
            className={
              "flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterRepetidor !== "all"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            {filterRepetidor === "repetidor" && "Rep. Sí"}
            {filterRepetidor === "noRepetidor" && "Rep. No"}
            {filterRepetidor === "all" && "Rep."}
          </button>
          <button
            onClick={handleFantasmaClick}
            title="Filtrar Fantasma: No › Sí › Todo › No"
            className={
              "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterFantasma !== "todo"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            <Ghost className="w-3.5 h-3.5 shrink-0" />
            {filterFantasma === "no" && "No"}
            {filterFantasma === "si" && "Sí"}
          </button>
          <button
            onClick={handleSustitucionClick}
            title="Filtrar sustitución: Pendientes › Vinculados › Sustituidos › Sin Estado › Discrepancia › Mostrar todos"
            className={
              "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterSustitucion === "pendiente"
                ? "bg-[var(--tc-card)] shadow-sm text-orange-600"
                : filterSustitucion === "vinculado"
                  ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-info-ink)]"
                  : filterSustitucion === "sustituido"
                    ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-ink-soft)]"
                    : filterSustitucion === "sinEstado"
                      ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-ink-soft)]"
                      : filterSustitucion === "discrepancia"
                        ? "bg-[var(--tc-card)] shadow-sm"
                        : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
            style={filterSustitucion === "discrepancia" ? { color: "var(--tc-violet-ink)" } : undefined}
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" />
            {filterSustitucion === "pendiente" && "Pendientes"}
            {filterSustitucion === "vinculado" && "Vinculados"}
            {filterSustitucion === "sustituido" && "Sustituidos"}
            {filterSustitucion === "sinEstado" && "Sin Estado"}
            {filterSustitucion === "discrepancia" && "Discrepancia"}
          </button>
          <button
            onClick={() => setFilter2Espec((v) => !v)}
            title="Solo alumnos con el mismo nombre y dos instrumentos (dos especialidades)"
            className={
              "flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filter2Espec
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            2Espec
          </button>
          <button
            onClick={() => setFilterAmpliacion((v) => !v)}
            title="Solo matrículas ampliadas: la matrícula de origen y su ampliación"
            className={
              "flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterAmpliacion
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            Amplia.
          </button>
          <button
            onClick={handleAnulacionClick}
            title="Filtrar anulación: Desactivado › Solo anuladas › Solo no anuladas"
            className={
              "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterAnulacion === "anuladas"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-danger-ink)]"
                : filterAnulacion === "noAnuladas"
                  ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-success-ink)]"
                  : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            <Ban className="w-3.5 h-3.5 shrink-0" />
            {filterAnulacion === "all" && "Anul."}
            {filterAnulacion === "anuladas" && "Anuladas"}
            {filterAnulacion === "noAnuladas" && "No anul."}
          </button>
          <button
            onClick={handleFormaPagoClick}
            title={
              "Forma de pago: Todas › Pago total › Solicita beca › Becado › Fraccionado\n" +
              `Total: ${cuentaFormaPago.unico} · Sol. beca: ${cuentaFormaPago.solicitaBeca} · ` +
              `Becado: ${cuentaFormaPago.becado} · Fraccionado: ${cuentaFormaPago.fraccionado}`
            }
            className={
              "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterFormaPago !== "all"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]"
                : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            {ETIQUETA_FORMA_PAGO[filterFormaPago]}
            {filterFormaPago !== "all" && ` (${cuentaFormaPago[filterFormaPago]})`}
          </button>
          <button
            onClick={handleSegundoPagoClick}
            title={
              "2.º pago de la tasa (pago fraccionado): Desactivado › Pendientes › Pagados\n" +
              `Pendientes: ${cuentaSegundoPago.pendiente} · Pagados: ${cuentaSegundoPago.pagado}`
            }
            className={
              "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
              (filterSegundoPago === "pendiente"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-warn-ink)]"
                : filterSegundoPago === "pagado"
                  ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-success-ink)]"
                  : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
            }
          >
            <Euro className="w-3.5 h-3.5 shrink-0" />
            {filterSegundoPago === "all" && "2.º pago"}
            {filterSegundoPago === "pendiente" && `Pendientes (${cuentaSegundoPago.pendiente})`}
            {filterSegundoPago === "pagado" && `Pagados (${cuentaSegundoPago.pagado})`}
          </button>
        </div>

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
