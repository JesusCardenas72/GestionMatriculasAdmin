import { soloCambiados } from "./cambiosFicha";

type Ficha = { apellidos: string; telefono: string | null; anulacion: boolean };

const guardado: Ficha = { apellidos: "GARCÍA LÓPEZ", telefono: "600111222", anulacion: false };
const inicial = { apellidos: "GARCÍA LÓPEZ", telefono: "600111222", anulacion: false };
// Lo que se guardaría: los apellidos pasan a formato «Título».
const normalizar = (f: typeof inicial): Partial<Ficha> => ({
  apellidos: f.apellidos.trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()),
  telefono: f.telefono.trim() || null,
  anulacion: f.anulacion,
});

describe("soloCambiados", () => {
  it("un campo tocado y dejado igual no se guarda ni cambia de formato", () => {
    expect(soloCambiados(inicial, inicial, normalizar(inicial), guardado)).toEqual({});
  });

  it("añadir solo espacios no cuenta como cambio", () => {
    const actual = { ...inicial, apellidos: " GARCÍA LÓPEZ  " };
    expect(soloCambiados(inicial, actual, normalizar(actual), guardado)).toEqual({});
  });

  it("solo se guarda el campo cambiado, no el resto de la ficha", () => {
    const actual = { ...inicial, telefono: "600999888" };
    expect(soloCambiados(inicial, actual, normalizar(actual), guardado)).toEqual({ telefono: "600999888" });
  });

  it("un cambio real se guarda con su formato", () => {
    const actual = { ...inicial, apellidos: "garcía pérez" };
    expect(soloCambiados(inicial, actual, normalizar(actual), guardado)).toEqual({ apellidos: "García Pérez" });
  });

  it("las casillas cuentan cuando cambian", () => {
    const actual = { ...inicial, anulacion: true };
    expect(soloCambiados(inicial, actual, normalizar(actual), guardado)).toEqual({ anulacion: true });
  });

  it("volver al valor guardado tras cambiarlo no guarda nada", () => {
    const actual = { ...inicial, telefono: "600111222" };
    expect(soloCambiados({ ...inicial, telefono: "611" }, actual, normalizar(actual), guardado)).toEqual({});
  });
});
