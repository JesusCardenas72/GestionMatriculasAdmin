import { columnasQueCaben } from "../columnasAsignaturas";

describe("columnasQueCaben", () => {
  it("pone hasta tres columnas si caben enteras", () => {
    expect(columnasQueCaben(1000, 300, 4)).toBe(3);
    expect(columnasQueCaben(1400, 300, 4)).toBe(3);
  });
  it("baja a dos o a una cuando no caben", () => {
    expect(columnasQueCaben(700, 300, 4)).toBe(2);
    expect(columnasQueCaben(500, 300, 4)).toBe(1);
    expect(columnasQueCaben(200, 300, 4)).toBe(1);
  });
  it("sin medidas (o en pruebas) deja una columna", () => {
    expect(columnasQueCaben(0, 300, 4)).toBe(1);
    expect(columnasQueCaben(900, 0, 4)).toBe(1);
  });
});
