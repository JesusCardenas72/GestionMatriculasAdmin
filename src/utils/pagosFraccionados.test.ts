import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../api/types";
import {
  categoriaFormaPago,
  clavePago,
  enriquecerFilasConPago,
  fechaCorta,
  hoyIso,
  importesFraccionado,
  pagoDe,
  situacionSegundoPago,
  textoSituacionSegundoPago,
} from "./pagosFraccionados";
import { alumnosSegundoPlazo } from "./recordatorioFraccionado";

const m = (o: Partial<MatriculaLocal>): MatriculaLocal =>
  ({
    localId: "loc",
    rowId: "row",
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

const pago = { fecha: "2026-12-03", marcadoEn: "2026-12-03T10:00:00.000Z" };

describe("2.º pago (pago fraccionado)", () => {
  it("se guarda por rowId y, sin nube, por localId", () => {
    expect(clavePago(m({}))).toBe("row");
    expect(clavePago(m({ rowId: null }))).toBe("loc");
  });

  it("una marca puesta antes de subir la matrícula sigue valiendo con rowId", () => {
    expect(pagoDe(m({}), { loc: pago })).toEqual(pago);
  });

  it("pendiente o pagado solo para quien tiene que hacer el 2.º pago", () => {
    expect(situacionSegundoPago(m({}), {})).toBe("pendiente");
    expect(situacionSegundoPago(m({}), { row: pago })).toBe("pagado");
    expect(situacionSegundoPago(m({ formaPago: "unico" }), {})).toBeNull();
    expect(situacionSegundoPago(m({ reduccionTasas: "fam_num_especial" }), {})).toBeNull();
    expect(situacionSegundoPago(m({ anulacion: true }), {})).toBeNull();
    expect(situacionSegundoPago(m({ esTemporal: true }), {})).toBeNull();
  });

  it("el recordatorio deja fuera a quien ya ha pagado", () => {
    const pagos = { row: pago };
    const { alumnos, excluidos } = alumnosSegundoPlazo(
      [m({}), m({ localId: "l2", rowId: "r2", nombre: "Luis" })],
      (x) => !!pagoDe(x, pagos),
    );
    expect(alumnos.map((a) => a.nombre)).toEqual(["Luis"]);
    expect(excluidos).toMatchObject([{ nombre: "Ana López", motivo: "Ya ha hecho el 2.º pago" }]);
  });

  it("fechas", () => {
    expect(hoyIso(new Date(2026, 11, 3))).toBe("2026-12-03");
    expect(fechaCorta("2026-12-03")).toBe("03/12/2026");
  });

  it("forma de pago escrita de cualquier manera", () => {
    expect(categoriaFormaPago("unico")).toBe("unico");
    expect(categoriaFormaPago("Pago Único")).toBe("unico");
    expect(categoriaFormaPago("beca")).toBe("solicitaBeca");
    expect(categoriaFormaPago("Solicita Beca")).toBe("solicitaBeca");
    expect(categoriaFormaPago("Becado")).toBe("becado");
    expect(categoriaFormaPago("Pago Fraccionado")).toBe("fraccionado");
    expect(categoriaFormaPago(null)).toBeNull();
  });

  it("columnas de Informes: Sí/No con fecha, y vacías si no hay 2.º pago", () => {
    const local = m({ rowId: "r1", localId: "l1" });
    type Fila = { rowId: string; _localId?: string; formaPago: string | null; ensenanzaCurso: string; reduccionTasas: string | null; pagado2Plazo?: string | null; fecha2Plazo?: string | null };
    const filas: Fila[] = [
      { rowId: "l1", _localId: "l1", formaPago: "fraccionado", ensenanzaCurso: "EP1", reduccionTasas: "ninguna" },
      { rowId: "r9", formaPago: "Pago Fraccionado", ensenanzaCurso: "EE1", reduccionTasas: null },
      { rowId: "r3", formaPago: "unico", ensenanzaCurso: "EP1", reduccionTasas: null },
    ];
    const res = enriquecerFilasConPago(filas, [local], { r1: pago });
    expect(res.map((f) => [f.pagado2Plazo, f.fecha2Plazo])).toEqual([
      ["Sí", "2026-12-03"],
      ["No", null],
      [null, null],
    ]);
  });

  it("importes del 1.er y 2.º pago (calculadora del formulario web)", () => {
    // EP1, primer año: 10 + 25 + 116 = 151 y 116.
    expect(importesFraccionado({ ensenanzaCurso: "EP1", reduccionTasas: "ninguna" })).toEqual({ primerPago: 151, segundoPago: 116 });
    // EP3: 10 + 174 = 184 y 174.
    expect(importesFraccionado({ ensenanzaCurso: "EP3", reduccionTasas: null })).toEqual({ primerPago: 184, segundoPago: 174 });
    // Familia numerosa general: todo a la mitad (EE3: 5 + 47 = 52 y 47).
    expect(importesFraccionado({ ensenanzaCurso: "EE3", reduccionTasas: "fam_num_general" })).toEqual({ primerPago: 52, segundoPago: 47 });
    expect(importesFraccionado({ ensenanzaCurso: "", reduccionTasas: null })).toBeNull();
  });

  it("situación del 2.º pago: pendiente o con su fecha", () => {
    expect(textoSituacionSegundoPago(null)).toBe("2.º pago pendiente");
    expect(textoSituacionSegundoPago({ fecha: "2026-12-09", marcadoEn: "2026-12-09T10:00:00Z" })).toBe("2.º pago 09/12/2026");
  });

  it("columnas de importe y situación en Informes", () => {
    const local = m({ rowId: "r1", localId: "l1" });
    type Fila = { rowId: string; _localId?: string; formaPago: string | null; ensenanzaCurso: string; reduccionTasas: string | null; importe1Pago?: number | null; importe2Pago?: number | null; situacion2Pago?: string | null };
    const filas: Fila[] = [
      { rowId: "l1", _localId: "l1", formaPago: "fraccionado", ensenanzaCurso: "EP1", reduccionTasas: "ninguna" },
      { rowId: "r9", formaPago: "Pago Fraccionado", ensenanzaCurso: "EP3", reduccionTasas: null },
      { rowId: "r3", formaPago: "unico", ensenanzaCurso: "EP1", reduccionTasas: null },
    ];
    const res = enriquecerFilasConPago(filas, [local], { r1: pago });
    expect(res.map((f) => [f.importe1Pago, f.importe2Pago, f.situacion2Pago])).toEqual([
      [151, 116, "2.º pago 03/12/2026"],
      [184, 174, "2.º pago pendiente"],
      [null, null, null],
    ]);
  });
});
