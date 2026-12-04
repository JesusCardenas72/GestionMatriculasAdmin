import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../api/types";
import {
  categoriaFormaPago,
  clavePago,
  enriquecerFilasConPago,
  fechaCorta,
  hoyIso,
  pagoDe,
  situacionSegundoPago,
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
});
