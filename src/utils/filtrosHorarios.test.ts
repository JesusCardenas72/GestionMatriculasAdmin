import { describe, it, expect } from "vitest";
import type { HorarioAlumno } from "../horarios/types";
import {
  FILTROS_CORREOS,
  FILTROS_REVISION,
  coincideBusqueda,
  contarPorFiltro,
  cumpleFiltroCorreos,
  cumpleFiltroRevision,
  nombresConDosEspecialidades,
  type CriteriosFiltro,
} from "./filtrosHorarios";

const alumno = (clave: string, nombre: string, especialidad: string, email = ""): HorarioAlumno =>
  ({ clave, nombre, especialidad, email, ensenanzaCurso: "1º EE.PP.", clases: [] }) as unknown as HorarioAlumno;

const ana1 = alumno("a1", "García, Ana", "Piano", "ana@example.com");
const ana2 = alumno("a2", "García, Ana", "Violín", "ana@example.com");
const beto = alumno("b", "López, Beto", "Canto", "beto@example.com");
const carlos = alumno("c", "Ruiz, Carlos", "Flauta");
const todos = [ana1, ana2, beto, carlos];

const criterios: CriteriosFiltro = {
  enviado: (a) => a.clave === "b",
  esNuevo: (a) => a.clave === "c",
  dosEspecialidades: nombresConDosEspecialidades(todos),
};

describe("filtros de Horarios", () => {
  it("detecta a quien tiene dos especialidades", () => {
    expect([...criterios.dosEspecialidades]).toHaveLength(1);
    expect(cumpleFiltroRevision(ana2, "dosEspecialidades", criterios)).toBe(true);
    expect(cumpleFiltroRevision(beto, "dosEspecialidades", criterios)).toBe(false);
  });

  it("«Pendientes» son solo los que tienen email y no han recibido nada", () => {
    const cuenta = contarPorFiltro(todos, FILTROS_CORREOS, (a, f) => cumpleFiltroCorreos(a, f, criterios));
    expect(cuenta).toEqual({ todos: 4, pendientes: 2, enviados: 1, sinEmail: 1, nuevos: 1, sinHorario: 0 });
  });

  it("cuenta los filtros de Revisar", () => {
    const cuenta = contarPorFiltro(todos, FILTROS_REVISION, (a, f) => cumpleFiltroRevision(a, f, criterios));
    expect(cuenta).toEqual({ todos: 4, nuevos: 1, dosEspecialidades: 2, sinEmail: 1 });
  });

  it("la búsqueda mira nombre, especialidad y curso", () => {
    expect(coincideBusqueda(beto, "canto")).toBe(true);
    expect(coincideBusqueda(beto, "eepp")).toBe(false);
    expect(coincideBusqueda(beto, "1º ee")).toBe(true);
    expect(coincideBusqueda(beto, "  ")).toBe(true);
  });
});
