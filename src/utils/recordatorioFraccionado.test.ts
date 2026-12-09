import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../api/types";
import { ESTADO_ASIGNATURA } from "../api/types";
import { calcularSegundoPago } from "./ampliacionUtils";
import { alumnosSegundoPlazo, esPagoFraccionado, plazoPorDefecto } from "./recordatorioFraccionado";
import { buildRecordatorioSegundoPlazoHtml } from "./emailsAlumno";

const base = (o: Partial<MatriculaLocal>): MatriculaLocal =>
  ({
    localId: "x",
    nombre: "Ana",
    apellidos: "López",
    email: "ana@x.com",
    ensenanzaCurso: "EP1",
    especialidad: "Piano",
    formaPago: "fraccionado",
    reduccionTasas: "ninguna",
    anulacion: false,
    ampliacion: false,
    ...o,
  }) as MatriculaLocal;

describe("recordatorio del 2.º plazo", () => {
  it("reconoce el pago fraccionado escrito de las dos formas", () => {
    expect(esPagoFraccionado("fraccionado")).toBe(true);
    expect(esPagoFraccionado("Pago Fraccionado")).toBe(true);
    expect(esPagoFraccionado("unico")).toBe(false);
    expect(esPagoFraccionado(null)).toBe(false);
  });

  it("calcula la mitad de la parte académica de cada alumno", () => {
    const { alumnos } = alumnosSegundoPlazo([
      base({ localId: "1" }), // EP1: parte académica 232 → 116
      base({ localId: "2", nombre: "Luis", ensenanzaCurso: "EE3", reduccionTasas: "fam_num_general" }), // 188 × 50 % = 94 → 47
    ]);
    expect(alumnos.map((a) => [a.nombre, a.segundoPagoTotal])).toEqual([
      ["Ana", 116],
      ["Luis", 47],
    ]);
  });

  it("deja fuera pago único, temporales, anuladas, exentos y sin correo", () => {
    const { alumnos, excluidos } = alumnosSegundoPlazo([
      base({ localId: "1", formaPago: "unico" }),
      base({ localId: "2", esTemporal: true }),
      base({ localId: "3", anulacion: true }),
      base({ localId: "4", nombre: "Eva", reduccionTasas: "fam_num_especial" }),
      base({ localId: "5", nombre: "Leo", email: "" }),
    ]);
    expect(alumnos).toEqual([]);
    expect(excluidos.map((e) => e.motivo)).toEqual(["Exento de tasas", "Sin correo electrónico"]);
  });

  it("junta en un solo correo la matrícula y la ampliación del mismo alumno", () => {
    const { alumnos } = alumnosSegundoPlazo([
      base({ localId: "a", ensenanzaCurso: "EP2", ampliacion: true, email: "padre@y.com" }),
      base({ localId: "o", ensenanzaCurso: "EP1" }),
    ]);
    expect(alumnos).toHaveLength(1);
    expect(alumnos[0].conceptos.map((c) => c.ensenanzaCurso)).toEqual(["EP1", "EP2"]);
    expect(alumnos[0].segundoPagoTotal).toBe(232);
    expect(alumnos[0].email.split(", ").sort()).toEqual(["ana@x.com", "padre@y.com"]);
  });

  it("el correo lleva el importe, el plazo y las dos formas de entregar el justificante", () => {
    const { alumnos } = alumnosSegundoPlazo([base({})]);
    const a = alumnos[0];
    const html = buildRecordatorioSegundoPlazoHtml({ ...a, curso: "26/27", plazo: plazoPorDefecto("26/27") });
    expect(html).toContain("116,00 €");
    expect(html).toContain("la primera semana de diciembre de 2026");
    expect(html).toContain("respondiendo a este correo");
    expect(html).toContain("De forma presencial");
    expect(html).toContain("GreJspModelo046_2012_P.jsp");
    expect(html).toContain("Total a ingresar (pto. 80)");
  });

  it("suma las pendientes (+20 %) y resta las convalidadas, como el formulario web", () => {
    const asig = (estado: number) => ({ estado }) as MatriculaLocal["asignaturas"][number];
    const { alumnos } = alumnosSegundoPlazo([
      // EP3: 348 + 58 × 1,2 = 417,60 → 208,80
      base({ localId: "1", nombre: "Ana", ensenanzaCurso: "EP3", asignaturas: [asig(ESTADO_ASIGNATURA.PENDIENTE)] }),
      // EP3: 348 − 58 = 290 → 145
      base({ localId: "2", nombre: "Bea", ensenanzaCurso: "EP3", asignaturas: [asig(ESTADO_ASIGNATURA.CONVALIDADA)] }),
    ]);
    expect(alumnos.map((a) => [a.nombre, a.segundoPagoTotal])).toEqual([
      ["Ana", 208.8],
      ["Bea", 145],
    ]);
  });

  it("repetidor: curso completo +20 % o solo las asignaturas sueltas", () => {
    const pend = { estado: ESTADO_ASIGNATURA.PENDIENTE } as MatriculaLocal["asignaturas"][number];
    const mat = { estado: ESTADO_ASIGNATURA.MATRICULADA } as MatriculaLocal["asignaturas"][number];
    expect(calcularSegundoPago({ ensenanzaCurso: "EP6", reduccionTasas: null, repetidor: true, asignaturas: [mat] })).toEqual({
      parteAcademica: 417.6,
      segundoPago: 208.8,
    });
    // Solo dos pendientes del último curso: 2 × 58 × 1,2 = 139,20 → 69,60
    expect(calcularSegundoPago({ ensenanzaCurso: "EP6", reduccionTasas: null, repetidor: true, asignaturas: [pend, pend] })).toEqual({
      parteAcademica: 139.2,
      segundoPago: 69.6,
    });
  });
});
