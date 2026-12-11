import { useState } from "react";
import { X, Download } from "lucide-react";
import { useCursosConocidos } from "../hooks/useCursosConocidos";
import { useCursoContext } from "../contexts/CursoContextProvider";
import {
  clasificarCurso,
  cursoActualHoy,
  cursoProximoHoy,
} from "../utils/cursoContext";
import { avisar } from "../utils/dialogos";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CursoSwitcherModal({ open, onClose }: Props) {
  const { curso: cursoActivo, setCurso } = useCursoContext();
  const { cursos } = useCursosConocidos();
  const [exportando, setExportando] = useState(false);

  if (!open) return null;

  const hoy = new Date();
  const actual = cursoActualHoy(hoy);
  const proximo = cursoProximoHoy(hoy);

  const cursosConBase = [...cursos];
  if (!cursosConBase.find((c) => c.curso === actual)) {
    cursosConBase.unshift({
      curso: actual,
      totalRegistros: 0,
      archivadoEn: null,
      ultimaModificacion: "",
    });
  }
  if (proximo && !cursosConBase.find((c) => c.curso === proximo)) {
    cursosConBase.unshift({
      curso: proximo,
      totalRegistros: 0,
      archivadoEn: null,
      ultimaModificacion: "",
    });
  }

  const ordenados = [...cursosConBase].sort((a, b) => b.curso.localeCompare(a.curso));

  const grupos = {
    proximo: ordenados.filter((c) => clasificarCurso(c.curso, hoy) === "proximo"),
    actual: ordenados.filter((c) => clasificarCurso(c.curso, hoy) === "actual"),
    historico: ordenados.filter((c) => clasificarCurso(c.curso, hoy) === "historico"),
  };

  const handleSelect = (curso: string) => {
    setCurso(curso);
    onClose();
  };

  const handleExportar = async () => {
    setExportando(true);
    try {
      const resultado = await window.adminAPI.cursos.exportarBackup();
      if (resultado && resultado.length > 0) {
        const lista = resultado.map((r) => r.fileName).join("\n");
        await avisar(`Backup exportado correctamente:\n${lista}`);
      } else if (resultado === null) {
        // usuario canceló
      } else {
        await avisar("No había cursos para exportar.");
      }
    } catch (e) {
      await avisar(`Error al exportar: ${(e as Error).message}`);
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40">
      <div className="bg-[var(--tc-surface)] rounded-xl shadow-xl w-80 mx-4 flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--tc-border-soft)]">
          <h2 className="text-base font-semibold text-[var(--tc-ink)]">Seleccionar curso escolar</h2>
          <button
            onClick={onClose}
            className="p-1 rounded text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-3 overflow-y-auto">
          {grupos.proximo.length > 0 && (
            <CursoGrupo
              label="Próximo"
              items={grupos.proximo}
              cursoActivo={cursoActivo}
              badgeClass="bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)]"
              onSelect={handleSelect}
            />
          )}
          {grupos.actual.length > 0 && (
            <CursoGrupo
              label="Actual"
              items={grupos.actual}
              cursoActivo={cursoActivo}
              badgeClass="bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)]"
              onSelect={handleSelect}
            />
          )}
          {grupos.historico.length > 0 && (
            <CursoGrupo
              label="Histórico"
              items={grupos.historico}
              cursoActivo={cursoActivo}
              badgeClass="bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]"
              onSelect={handleSelect}
              avisoSoloLectura
            />
          )}

          {cursosConBase.length === 0 && (
            <p className="text-sm text-[var(--tc-ink-soft)] text-center py-4">No hay cursos registrados</p>
          )}
        </div>

        <div className="border-t border-[var(--tc-border-soft)] p-3">
          <button
            onClick={handleExportar}
            disabled={exportando}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--tc-ink)] bg-[var(--tc-bg)] hover:bg-[var(--tc-bg-panel)] transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exportando ? "Exportando…" : "Exportar backup de todos los cursos"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GrupoProps {
  label: string;
  items: { curso: string; totalRegistros: number; ultimaModificacion: string }[];
  cursoActivo: string;
  badgeClass: string;
  onSelect: (curso: string) => void;
  avisoSoloLectura?: boolean;
}

function CursoGrupo({ label, items, cursoActivo, badgeClass, onSelect, avisoSoloLectura }: GrupoProps) {
  return (
    <div>
      <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--tc-ink-mute)] px-2 mb-1">
        {label}
      </p>
      <div className="space-y-0.5">
        {items.map((c) => {
          const isActive = c.curso === cursoActivo;
          return (
            <button
              key={c.curso}
              onClick={() => onSelect(c.curso)}
              className={
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors " +
                (isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-[var(--tc-ink)] hover:bg-[var(--tc-bg)]")
              }
            >
              <div className="flex items-center gap-2">
                <span className={`text-[12px] font-medium px-1.5 py-0.5 rounded ${badgeClass}`}>
                  {c.curso}
                </span>
                {avisoSoloLectura && (
                  <span className="text-[11px] text-[var(--tc-ink-mute)]">solo lectura</span>
                )}
              </div>
              <span className="text-xs text-[var(--tc-ink-mute)]">
                {c.totalRegistros > 0 ? `${c.totalRegistros} matrículas` : "—"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
