import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ChevronDown, ChevronRight, HelpCircle } from "lucide-react";
import alumnadoFantasmaIco from "../../../public/AlumnadoFantasma.ico";
import type { CargaHorarios } from "../../horarios/types";
import { useLocalMatriculas } from "../../hooks/useLocalMatriculas";
import { useAppMode } from "../../contexts/AppModeProvider";
import { contarTemporales } from "../../utils/asistenteTemporales";
import { GuiaAlumnosTemporalesModal } from "../../screens/GuiaAlumnosTemporalesModal";
import { CabeceraApartado } from "./Comunes";
import { CrearAlumnadoFantasma } from "./CrearAlumnadoFantasma";
import { ListaAlumnadoFantasma } from "./ListaAlumnadoFantasma";
import { GenerarExcelHorarios } from "./GenerarExcelHorarios";
import { CargarExcelHorarios } from "./CargarExcelHorarios";

/**
 * Horarios → «1 · Preparar». Todo el ciclo del Excel, en el orden en que se
 * trabaja y de arriba abajo:
 *
 *   1 · Alumnado fantasma   (plegable: se usa sobre todo durante la matriculación)
 *   2 · Generar el Excel
 *   3 · Cargar el Excel relleno
 *
 * Arriba, fija, una guía con los tres pasos y su estado: al pulsar uno, la
 * pantalla baja hasta él. El apartado 1 se abre solo cuando hay fantasmas
 * pendientes de matrícula; si no, queda plegado mostrando su estado, y se puede
 * abrir o cerrar a mano. Los apartados no se bloquean entre sí.
 */
export function ExcelHorariosPanel({
  curso,
  carga,
  cargando,
  onCargar,
  onBorrar,
  onVerIndividuales,
  onIrAProfesorado,
}: {
  curso: string;
  carga: CargaHorarios | null;
  cargando: boolean;
  onCargar: () => Promise<string | null>;
  onBorrar: () => Promise<void>;
  onVerIndividuales: () => void;
  onIrAProfesorado?: () => void;
}) {
  const { isSoloLectura } = useAppMode();
  const { matriculas, isLoading, guardarLote, actualizar, eliminar } = useLocalMatriculas(curso);
  const [showGuia, setShowGuia] = useState(false);
  const { nTemporales, nPendientes } = useMemo(() => contarTemporales(matriculas), [matriculas]);
  // `null` = automático (abierto si hay fantasmas pendientes); si no, lo que eligió el usuario.
  const [fantasmaManual, setFantasmaManual] = useState<boolean | null>(null);
  const fantasmaAbierto = fantasmaManual ?? nPendientes > 0;

  const nAlumnos = carga?.alumnos.length ?? 0;
  const estadoFantasma =
    nTemporales === 0 ? "Aún no hay alumnos fantasma en este curso." : `${nTemporales} creados · ${nPendientes} pendientes de matrícula`;

  const irA = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      {/* Guía de los tres pasos, siempre a la vista */}
      <nav
        aria-label="Pasos de Preparar"
        className="sticky top-0 z-10 border-b border-[var(--tc-border)] bg-[var(--tc-bg)]/95 backdrop-blur px-5 py-2"
      >
        <ol className="max-w-5xl mx-auto flex items-center gap-1 flex-wrap">
          <Paso n={1} texto="Alumnado fantasma" estado={nPendientes > 0 ? `${nPendientes} pendientes` : nTemporales === 0 ? "ninguno" : "al día"} aviso={nPendientes > 0} onClick={() => { setFantasmaManual(true); irA("preparar-paso-1"); }} />
          <ChevronRight aria-hidden className="w-4 h-4 text-[var(--tc-ink-mute)]" />
          <Paso n={2} texto="Generar el Excel" estado="para el profesorado" onClick={() => irA("preparar-paso-2")} />
          <ChevronRight aria-hidden className="w-4 h-4 text-[var(--tc-ink-mute)]" />
          <Paso n={3} texto="Cargar el Excel relleno" estado={nAlumnos > 0 ? `${nAlumnos} alumnos cargados` : "sin cargar"} onClick={() => irA("preparar-paso-3")} />
        </ol>
      </nav>

      <div className="max-w-5xl mx-auto p-5">
        {/* 1 · Alumnado fantasma */}
        <section
          id="preparar-paso-1"
          className="scroll-mt-16 bg-[var(--tc-card)] rounded-2xl border border-[var(--tc-border)] shadow-sm p-5 flex flex-col gap-4"
        >
          <CabeceraApartado
            n={1}
            icono={<img src={alumnadoFantasmaIco} alt="" className="h-[46px] w-auto" />}
            titulo="Alumnado fantasma"
            estado={estadoFantasma}
            acciones={
              <>
                <button
                  onClick={() => setShowGuia(true)}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[var(--tc-border)] text-xs font-medium text-[var(--tc-primary)] hover:bg-[var(--tc-primary-tint)] transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                  ¿Cómo funciona?
                </button>
                <button
                  onClick={() => setFantasmaManual(!fantasmaAbierto)}
                  aria-expanded={fantasmaAbierto}
                  aria-controls="preparar-fantasma-contenido"
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-[var(--tc-border)] text-xs font-medium text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition-colors"
                >
                  <ChevronDown className={"w-4 h-4 transition-transform " + (fantasmaAbierto ? "rotate-180" : "")} />
                  {fantasmaAbierto ? "Ocultar" : "Mostrar"}
                </button>
              </>
            }
          />
          {fantasmaAbierto && (
            <div id="preparar-fantasma-contenido" className="flex flex-col gap-4">
              <p className="text-[12px] text-[var(--tc-ink-mute)] leading-relaxed -mt-2">
                Plazas previstas por curso y especialidad para que el profesorado pueda poner horario antes de que el
                alumnado se matricule. Salen en el Excel como «PDTE. N — Especialidad Curso» con fondo naranja.
              </p>
              <CrearAlumnadoFantasma curso={curso} matriculas={matriculas} guardarLote={guardarLote} disabled={isSoloLectura} />
              {/* La lista tiene alto acotado: solo se desplazan sus filas. */}
              <div className="border-t border-[var(--tc-border-soft)] pt-4 h-[60vh] min-h-[360px] flex flex-col">
                <ListaAlumnadoFantasma
                  curso={curso}
                  matriculas={matriculas}
                  isLoading={isLoading}
                  actualizar={actualizar}
                  eliminar={eliminar}
                />
              </div>
            </div>
          )}
        </section>

        <Conector />

        {/* 2 · Generar */}
        <div id="preparar-paso-2" className="scroll-mt-16">
          <GenerarExcelHorarios
            curso={curso}
            matriculas={matriculas}
            actualizar={actualizar}
            disabled={isSoloLectura}
            hayHorariosGuardados={nAlumnos > 0}
            onIrAProfesorado={onIrAProfesorado}
          />
        </div>

        <Conector texto="el profesorado lo rellena y te lo devuelve" />

        {/* 3 · Cargar */}
        <div id="preparar-paso-3" className="scroll-mt-16">
          <CargarExcelHorarios
            curso={curso}
            matriculas={matriculas}
            carga={carga}
            cargando={cargando}
            disabled={isSoloLectura}
            onCargar={onCargar}
            onBorrar={onBorrar}
            onVerIndividuales={onVerIndividuales}
          />
        </div>

        <p className="text-[12px] text-[var(--tc-ink-mute)] leading-relaxed px-1 mt-4">
          El ciclo se repite: según llegan matrículas, vincúlalas en Local con su alumno fantasma, vuelve a
          generar el Excel (sale ya con los horarios cargados) y carga el que te devuelva el profesorado.
        </p>
      </div>

      {showGuia && <GuiaAlumnosTemporalesModal onCerrar={() => setShowGuia(false)} />}
    </div>
  );
}

/** Un paso de la guía superior: número, nombre y estado corto. */
function Paso({
  n,
  texto,
  estado,
  aviso = false,
  onClick,
}: {
  n: number;
  texto: string;
  estado: ReactNode;
  aviso?: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg hover:bg-[var(--tc-bg-panel)] transition text-left"
      >
        <span className="shrink-0 w-5 h-5 rounded-full bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] flex items-center justify-center text-[11px] font-bold">
          {n}
        </span>
        <span className="text-[13px] font-medium text-[var(--tc-ink)]">{texto}</span>
        <span
          className={
            "text-[12px] px-1.5 rounded-full border " +
            (aviso
              ? "bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)] border-[var(--tc-warn-border)]"
              : "text-[var(--tc-ink-mute)] border-transparent")
          }
        >
          {estado}
        </span>
      </button>
    </li>
  );
}

/** Flecha entre apartados, para que se lea el orden de arriba abajo. */
function Conector({ texto }: { texto?: string }) {
  return (
    <div aria-hidden className="flex items-center justify-center gap-2 py-2 text-[var(--tc-ink-mute)]">
      <ArrowDown className="w-4 h-4" />
      {texto && <span className="text-[12px]">{texto}</span>}
    </div>
  );
}
