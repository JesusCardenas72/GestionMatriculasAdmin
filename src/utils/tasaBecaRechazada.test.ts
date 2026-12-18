import { describe, expect, it } from "vitest";
import { ESTADO_ASIGNATURA } from "../api/types";
import { calcularTasaCompleta } from "./ampliacionUtils";
import { buildPagoBecaRechazadaHtml } from "./emailsAlumno";
import {
  eleccionInicial,
  escenariosTasa,
  exencionTotalGuardada,
  primerAnoPorDefecto,
  solicitoBeca,
} from "./tasaBecaRechazada";

const sin = { familiaNumerosaGeneral: false, matriculaHonor: false };
const fng = { familiaNumerosaGeneral: true, matriculaHonor: false };
const mh = { familiaNumerosaGeneral: false, matriculaHonor: true };
const ambas = { familiaNumerosaGeneral: true, matriculaHonor: true };

describe("tasa completa (calculadora del formulario web)", () => {
  it("EP3 sin reducción: servicios generales + curso", () => {
    expect(calcularTasaCompleta({ ensenanzaCurso: "EP3" }, sin, false)?.total).toBe(358);
  });

  it("primer año suma la apertura de expediente", () => {
    expect(calcularTasaCompleta({ ensenanzaCurso: "EP1" }, sin, true)?.total).toBe(267);
  });

  it("familia numerosa general reduce toda la tasa a la mitad", () => {
    const t = calcularTasaCompleta({ ensenanzaCurso: "EP1" }, fng, true)!;
    expect(t.total).toBe(133.5);
    expect(t.descuentoFamiliaNumerosa).toBe(133.5);
  });

  it("matrícula de honor descuenta 58 € antes de la reducción", () => {
    expect(calcularTasaCompleta({ ensenanzaCurso: "EP3" }, mh, false)?.total).toBe(300);
    expect(calcularTasaCompleta({ ensenanzaCurso: "EP3" }, ambas, false)?.total).toBe(150);
  });

  it("repetidor del último curso: +20 % en curso y servicios generales", () => {
    // EE4: 188 × 1,2 = 225,6 + 10 × 1,2 = 12 → 237,6
    expect(calcularTasaCompleta({ ensenanzaCurso: "EE4", repetidor: true }, sin, false)?.total).toBe(237.6);
  });

  it("descuenta las convalidadas", () => {
    const asignaturas = [{ estado: ESTADO_ASIGNATURA.CONVALIDADA }];
    expect(calcularTasaCompleta({ ensenanzaCurso: "EE3", asignaturas }, sin, false)?.total).toBe(10 + 188 - 47);
  });

  it("sin curso reconocible no calcula", () => {
    expect(calcularTasaCompleta({ ensenanzaCurso: "" }, sin, false)).toBeNull();
    expect(escenariosTasa({ ensenanzaCurso: "", repetidor: false, asignaturas: [] }, false)).toEqual([]);
  });
});

describe("reglas del correo de becarios rechazados", () => {
  it("las cuatro posibilidades, en orden", () => {
    const e = escenariosTasa({ ensenanzaCurso: "EP3", repetidor: false, asignaturas: [] }, false);
    expect(e.map((x) => [x.id, x.tasa.total])).toEqual([
      ["ninguna", 358],
      ["fng", 179],
      ["mh", 300],
      ["fng-mh", 150],
    ]);
  });

  it("primer año por defecto en 1.º", () => {
    expect(primerAnoPorDefecto("EE1")).toBe(true);
    expect(primerAnoPorDefecto("EP1")).toBe(true);
    expect(primerAnoPorDefecto("EP2")).toBe(false);
  });

  it("parte de la reducción guardada", () => {
    expect(eleccionInicial("fam_num_general")).toEqual(fng);
    expect(eleccionInicial("Solicitante de beca")).toBeNull();
    expect(eleccionInicial(null)).toBeNull();
  });

  it("detecta exención total y solicitud de beca", () => {
    expect(exencionTotalGuardada("fam_num_especial")).toBe("fam_num_especial");
    expect(exencionTotalGuardada("fam_num_general")).toBeNull();
    expect(exencionTotalGuardada("Solicitante de beca")).toBeNull();
    expect(solicitoBeca({ formaPago: "Solicitud de beca", reduccionTasas: null })).toBe(true);
    expect(solicitoBeca({ formaPago: "unico", reduccionTasas: "ninguna" })).toBe(false);
  });
});

describe("correo de becarios rechazados", () => {
  const datos = {
    nombre: "Ana",
    apellidos: "Prueba",
    curso: "26/27",
    ensenanzaCurso: "EP3",
    especialidad: "Piano",
    plazo: "los diez días siguientes",
  };
  const escenarios = escenariosTasa({ ensenanzaCurso: "EP3", repetidor: false, asignaturas: [] }, false);

  it("sin reducción indicada: cuadro con todas y aviso de familia numerosa", () => {
    const html = buildPagoBecaRechazadaHtml({ ...datos, eleccion: null, tasa: null, escenarios });
    expect(html).toContain("no ha sido admitida");
    expect(html).toContain("358,00 €");
    expect(html).toContain("179,00 €");
    expect(html).toContain("300,00 €");
    expect(html).toContain("150,00 €");
    expect(html).toContain("documentación acreditativa");
    expect(html).toContain("según el cuadro de este correo");
    expect(html).toContain("GreJspModelo046");
  });

  it("con matrícula de honor sola: un importe y sin aviso de familia numerosa", () => {
    const tasa = calcularTasaCompleta({ ensenanzaCurso: "EP3" }, mh, false);
    const html = buildPagoBecaRechazadaHtml({ ...datos, eleccion: mh, tasa, escenarios });
    expect(html).toContain("(300,00 €)");
    expect(html).not.toContain("358,00 €");
    expect(html).not.toContain("documentación acreditativa");
  });

  it("con familia numerosa general: pide la documentación junto al justificante", () => {
    const tasa = calcularTasaCompleta({ ensenanzaCurso: "EP3" }, fng, false);
    const html = buildPagoBecaRechazadaHtml({ ...datos, eleccion: fng, tasa, escenarios });
    expect(html).toContain("(179,00 €)");
    expect(html).toContain("documentación acreditativa");
    expect(html).toContain("junto con la documentación que acredita la familia numerosa general");
  });
});
