import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../../api/types";
import type { HorarioAlumno } from "../../horarios/types";
import { construirFilasComunicar, datosOrdenFila } from "../filasComunicar";

// Datos inventados.
const mat = (p: Partial<MatriculaLocal> & { localId: string }): MatriculaLocal =>
  ({ nombre: "", apellidos: "", email: "", ensenanzaCurso: "EE1", especialidad: "Piano", asignaturas: [], ...p }) as MatriculaLocal;
const hor = (p: Partial<HorarioAlumno> & { clave: string; nombre: string }): HorarioAlumno =>
  ({ email: "", ensenanzaCurso: "EE1", especialidad: "Piano", clases: [], ...p }) as HorarioAlumno;

describe("construirFilasComunicar", () => {
  it("una fila por matrícula, con su horario por nombre o por el del fantasma al que sustituyó", () => {
    const filas = construirFilasComunicar(
      [
        hor({ clave: "h-ana", nombre: "Gómez, Ana", email: "ana@example.com" }),
        hor({ clave: "h-temp", nombre: "Mora_Temp, Eva_Temp", email: "eva@example.com", especialidad: "Flauta" }),
      ],
      [
        mat({ localId: "a", nombre: "Ana", apellidos: "Gómez", email: "ana@example.com" }),
        mat({ localId: "t", nombre: "Eva_Temp", apellidos: "Mora_Temp", esTemporal: true, temporalEstado: "sustituido", especialidad: "Flauta" }),
        mat({ localId: "e", nombre: "Eva", apellidos: "Mora", sustituyeATemporalId: "t", especialidad: "Flauta" }),
        mat({ localId: "s", nombre: "Sin", apellidos: "Horario", email: "sin@example.com" }),
      ],
    );
    const porId = Object.fromEntries(filas.map((f) => [f.matricula?.localId ?? f.id, f]));
    expect(filas).toHaveLength(4);
    expect(porId.a.horario?.clave).toBe("h-ana");
    expect(porId.e.horario?.clave).toBe("h-temp");
    expect(porId.e.nombre).toBe("Mora, Eva");
    expect(porId.t.horario).toBeNull();
    expect(porId.s.horario).toBeNull();
    expect(porId.s.id).toBe("m:s");
    expect(porId.s.email).toBe("sin@example.com");
  });

  it("con dos instrumentos, cada matrícula se queda el horario de su especialidad", () => {
    const filas = construirFilasComunicar(
      [
        hor({ clave: "h-piano", nombre: "Gómez, Ana", especialidad: "Piano" }),
        hor({ clave: "h-canto", nombre: "Gómez, Ana", especialidad: "Canto" }),
      ],
      [
        mat({ localId: "canto", nombre: "Ana", apellidos: "Gómez", especialidad: "Canto" }),
        mat({ localId: "piano", nombre: "Ana", apellidos: "Gómez", especialidad: "Piano" }),
      ],
    );
    expect(filas.map((f) => [f.matricula?.localId, f.horario?.clave])).toEqual([
      ["canto", "h-canto"],
      ["piano", "h-piano"],
    ]);
  });

  it("el horario que no casa con ninguna matrícula sigue en la lista, sin matrícula", () => {
    const filas = construirFilasComunicar([hor({ clave: "h-x", nombre: "Pérez, Luis" })], []);
    expect(filas).toEqual([expect.objectContaining({ id: "h-x", matricula: null, nombre: "Pérez, Luis" })]);
    expect(datosOrdenFila(filas[0]).nombre).toBe("Pérez Luis");
  });

  it("las matrículas anuladas no se quedan horario de nadie", () => {
    const filas = construirFilasComunicar(
      [hor({ clave: "h-ana", nombre: "Gómez, Ana" })],
      [mat({ localId: "anul", nombre: "Ana", apellidos: "Gómez", anulacion: true })],
    );
    expect(filas.find((f) => f.matricula?.localId === "anul")?.horario).toBeNull();
    expect(filas.find((f) => f.id === "h-ana")?.matricula).toBeNull();
  });
});
