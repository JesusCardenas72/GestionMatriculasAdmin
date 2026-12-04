import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../api/types";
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

  it("calcula el 40 % de la tasa de cada alumno", () => {
    const { alumnos } = alumnosSegundoPlazo([
      base({ localId: "1" }), // EP1: 232 + 10 = 242 → 96,80
      base({ localId: "2", nombre: "Luis", ensenanzaCurso: "EE3", reduccionTasas: "fam_num_general" }), // 94 + 10 = 104 → 41,60
    ]);
    expect(alumnos.map((a) => [a.nombre, a.segundoPagoTotal])).toEqual([
      ["Ana", 96.8],
      ["Luis", 41.6],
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
    expect(alumnos[0].segundoPagoTotal).toBe(193.6);
    expect(alumnos[0].email.split(", ").sort()).toEqual(["ana@x.com", "padre@y.com"]);
  });

  it("el correo lleva el importe, el plazo y las dos formas de entregar el justificante", () => {
    const { alumnos } = alumnosSegundoPlazo([base({})]);
    const a = alumnos[0];
    const html = buildRecordatorioSegundoPlazoHtml({ ...a, curso: "26/27", plazo: plazoPorDefecto("26/27") });
    expect(html).toContain("96,80 €");
    expect(html).toContain("la primera semana de diciembre de 2026");
    expect(html).toContain("respondiendo a este correo");
    expect(html).toContain("De forma presencial");
  });
});
