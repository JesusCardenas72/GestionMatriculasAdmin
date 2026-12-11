import { useState } from "react";
import { AlertTriangle, ClipboardList, ScanSearch, ShieldCheck } from "lucide-react";
import type { MatriculaLocal } from "../../api/types";
import type { HorariosCursoData } from "../../../electron/horarios-data-store";
import { useEscenarioHorario } from "../../contexts/EscenarioHorarioContext";
import { comprobarCoherenciaLocalHorario, type ComprobacionCoherencia } from "../../utils/comprobarCoherencia";
import type { HuerfanaAlmacen } from "../../utils/horariosPersistencia";
import { ModalComprobacionCoherencia } from "../modals/ModalComprobacionCoherencia";
import { calcularHuerfanas, ModalHuerfanas } from "../excelHorarios/GenerarExcelHorarios";
import { avisar } from "../../utils/dialogos";
import { MenuAcciones } from "./ControlesHorarios";

/**
 * «Comprobar ▾»: todas las comprobaciones de Horarios en un solo sitio, desde
 * cualquier fase. Son las mismas que siguen a mano donde se usan (apartados 2 y 3
 * de Preparar, Documento de grupos y Correos), y ninguna cambia nada.
 */
export function MenuComprobar({
  curso,
  matriculas,
  hayHorarios,
  onCobertura,
  onIntegridad,
}: {
  curso: string;
  matriculas: MatriculaLocal[];
  /** Sin horarios cargados, cobertura e integridad no tienen nada que mirar. */
  hayHorarios: boolean;
  onCobertura: () => void;
  /** Lleva a Comunicar › Documento de grupos y lanza allí el chequeo. */
  onIntegridad: () => void;
}) {
  const { escenarioActivo } = useEscenarioHorario();
  const [ocupado, setOcupado] = useState(false);
  const [coherencia, setCoherencia] = useState<ComprobacionCoherencia | null>(null);
  const [huerfanas, setHuerfanas] = useState<HuerfanaAlmacen[] | null>(null);

  const conEspera = async (fn: () => Promise<void>, error: string) => {
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      await avisar(`${error}\n\n${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      setOcupado(false);
    }
  };

  const comprobarCoherencia = () =>
    conEspera(async () => {
      // Con un horario histórico abierto se compara contra él; si no, contra el almacén.
      const store: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);
      setCoherencia(comprobarCoherenciaLocalHorario(matriculas, escenarioActivo ? escenarioActivo.entries : store.entries));
    }, "No se pudo comprobar la coherencia.");

  const comprobarHuerfanas = () =>
    conEspera(async () => setHuerfanas(await calcularHuerfanas(curso, matriculas)), "No se pudieron buscar las clases huérfanas.");

  return (
    <>
      <MenuAcciones
        texto="Comprobar"
        icono={<ShieldCheck className="w-4 h-4" />}
        ocupado={ocupado}
        acciones={[
          {
            id: "coherencia",
            texto: "Coherencia Local ↔ Horario",
            descripcion: "Matrículas de Local que no casan con los horarios cargados",
            icono: <ScanSearch className="w-4 h-4" />,
            onClick: comprobarCoherencia,
          },
          {
            id: "huerfanas",
            texto: "Clases que se quedarían fuera del Excel",
            descripcion: "Clases con horario guardado que no entrarían al generar el Excel",
            icono: <AlertTriangle className="w-4 h-4" />,
            onClick: comprobarHuerfanas,
          },
          {
            id: "cobertura",
            texto: "Cobertura de envíos",
            descripcion: hayHorarios ? "Quién ha recibido su horario por email y quién falta" : "Carga antes un Excel de horarios",
            icono: <ClipboardList className="w-4 h-4" />,
            onClick: onCobertura,
            deshabilitada: !hayHorarios,
          },
          {
            id: "integridad",
            texto: "Integridad del documento de grupos",
            descripcion: hayHorarios ? "Que todo lo cargado salga en el documento, sin faltas ni duplicados" : "Carga antes un Excel de horarios",
            icono: <ShieldCheck className="w-4 h-4" />,
            onClick: onIntegridad,
            deshabilitada: !hayHorarios,
          },
        ]}
      />
      {coherencia && <ModalComprobacionCoherencia resultado={coherencia} onClose={() => setCoherencia(null)} />}
      {huerfanas !== null && <ModalHuerfanas huerfanas={huerfanas} onClose={() => setHuerfanas(null)} />}
    </>
  );
}
