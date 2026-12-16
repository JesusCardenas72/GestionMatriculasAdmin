import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../../api/types";
import {
  CICLOS,
  FILTROS_LOCAL_INICIALES,
  compararOrden,
  contextoFiltrosLocal,
  cumpleFiltrosLocal,
  cumpleFiltrosSinMatricula,
  datosOrdenMatricula,
  siguienteOrden,
  type FiltrosLocal,
} from "../filtrosLocal";

// Datos inventados.
const mat = (p: Partial<MatriculaLocal> & { localId: string }): MatriculaLocal =>
  ({ nombre: "", apellidos: "", dni: "", ensenanzaCurso: "EE1", especialidad: "Piano", asignaturas: [], ...p }) as MatriculaLocal;

const datos = [
  mat({ localId: "1", nOrden: 3, nombre: "Ana", apellidos: "Gómez", repetidor: true }),
  mat({ localId: "2", nOrden: 1, nombre: "Luis", apellidos: "Pérez", anulacion: true, especialidad: "Canto" }),
  mat({ localId: "3", nOrden: 2, nombre: "Ana", apellidos: "Gómez", especialidad: "Violín", ampliada: true }),
  mat({ localId: "t", nombre: "Pdte", apellidos: "Plaza_Temp", esTemporal: true, temporalEstado: "pendiente" }),
];
const ctx = contextoFiltrosLocal(datos, null, {});
const con = (p: Partial<FiltrosLocal>) => ({ ...FILTROS_LOCAL_INICIALES, ...p });
const pasan = (f: FiltrosLocal) => datos.filter((m) => cumpleFiltrosLocal(m, f, ctx)).map((m) => m.localId);

describe("filtros de Local", () => {
  it("por defecto oculta las plazas fantasma", () => {
    expect(pasan(FILTROS_LOCAL_INICIALES)).toEqual(["1", "2", "3"]);
    expect(pasan(con({ fantasma: "si" }))).toEqual(["t"]);
    expect(pasan(con({ fantasma: "todo" }))).toEqual(["1", "2", "3", "t"]);
  });

  it("Rep., Anul., Amplia. y 2Espec", () => {
    expect(pasan(con({ repetidor: "repetidor" }))).toEqual(["1"]);
    expect(pasan(con({ anulacion: "anuladas" }))).toEqual(["2"]);
    expect(pasan(con({ anulacion: "noAnuladas" }))).toEqual(["1", "3"]);
    expect(pasan(con({ ampliacion: true }))).toEqual(["3"]);
    expect(pasan(con({ dosEspec: true }))).toEqual(["1", "3"]);
    expect(pasan(con({ sustitucion: "pendiente", fantasma: "todo" }))).toEqual(["t"]);
  });

  it("busca por nombre, apellidos y DNI, y filtra por curso y especialidad", () => {
    expect(pasan(con({ busqueda: "luis" }))).toEqual(["2"]);
    expect(pasan(con({ especialidad: "Violín" }))).toEqual(["3"]);
  });

  it("ordena como Local: sin orden, nº de orden de mayor a menor; cada clic asc › desc › nada", () => {
    const ordenar = (orden: FiltrosLocal["orden"]) =>
      datos
        .filter((m) => !m.esTemporal)
        .sort((a, b) => compararOrden(datosOrdenMatricula(a), datosOrdenMatricula(b), orden))
        .map((m) => m.localId);
    expect(ordenar(FILTROS_LOCAL_INICIALES.orden)).toEqual(["1", "3", "2"]);
    const asc = siguienteOrden(FILTROS_LOCAL_INICIALES.orden, "nOrden");
    expect(ordenar(asc)).toEqual(["2", "3", "1"]);
    expect(siguienteOrden(siguienteOrden(asc, "nOrden"), "nOrden")).toEqual({ campo: null, dir: "desc" });
  });

  it("una fila sin matrícula solo pasa la búsqueda, el curso y la especialidad", () => {
    const fila = { texto: "Pérez, Luis", ensenanzaCurso: "EE1", especialidad: "Piano" };
    expect(cumpleFiltrosSinMatricula(fila, con({ busqueda: "pérez" }))).toBe(true);
    expect(cumpleFiltrosSinMatricula(fila, con({ repetidor: "repetidor" }))).toBe(false);
    expect(cumpleFiltrosSinMatricula(fila, con({ anulacion: "noAnuladas" }))).toBe(true);
  });

  it("los botones cíclicos vuelven al principio", () => {
    expect(CICLOS.formaPago("fraccionado")).toBe("all");
    expect(CICLOS.sustitucion("discrepancia")).toBe("all");
    expect(CICLOS.fantasma("todo")).toBe("no");
  });
});
