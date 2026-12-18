import { describe, expect, it } from "vitest";
import {
  ESTADO_FICHA_INICIAL,
  anchoPdf,
  conAncho,
  conTamano,
  leerEstadoFicha,
  pasoTamano,
  tamanoActual,
  tieneDivisor,
  type EstadoFicha,
} from "./disposicionFicha";

const con = (cambios: Partial<EstadoFicha>): EstadoFicha => ({ ...ESTADO_FICHA_INICIAL, ...cambios });

describe("disposicionFicha", () => {
  it("empieza en C con el PDF a la mitad", () => {
    expect(ESTADO_FICHA_INICIAL.disposicion).toBe("C");
    expect(tamanoActual(ESTADO_FICHA_INICIAL)).toBe("normal");
    expect(anchoPdf(ESTADO_FICHA_INICIAL)).toBe(50);
  });

  it("cada disposición guarda su propio tamaño", () => {
    const e = conTamano(con({ disposicion: "A" }), "max");
    expect(e.tamanoA).toBe("max");
    expect(tamanoActual({ ...e, disposicion: "C" })).toBe("normal");
  });

  it("las tres disposiciones pueden llevar el PDF a una ventana aparte", () => {
    for (const d of ["A", "B", "C"] as const) {
      expect(tamanoActual(conTamano(con({ disposicion: d }), "aparte"))).toBe("aparte");
    }
    const a = con({ disposicion: "A" });
    expect(conTamano(a, "t1" as never)).toBe(a);
  });

  it("Ctrl+→ / Ctrl+← recorren minimizar, normal y maximizar sin pasarse", () => {
    let c = con({ disposicion: "C", tamanoC: "min" });
    const vistos = [tamanoActual(c)];
    for (let i = 0; i < 4; i++) {
      c = pasoTamano(c, 1);
      vistos.push(tamanoActual(c));
    }
    expect(vistos).toEqual(["min", "normal", "max", "max", "max"]);
    expect(tamanoActual(pasoTamano(con({ disposicion: "A", tamanoA: "min" }), -1))).toBe("min");
  });

  it("desde la ventana aparte cualquier paso vuelve a acoplar el PDF", () => {
    const b = con({ disposicion: "B", tamanoB: "aparte" });
    expect(tamanoActual(pasoTamano(b, 1))).toBe("normal");
    expect(tamanoActual(pasoTamano(b, -1))).toBe("normal");
  });

  it("ancho del PDF según el tamaño", () => {
    expect(anchoPdf(con({ disposicion: "C" }))).toBe(50);
    expect(anchoPdf(con({ disposicion: "A", anchoA: 60 }))).toBe(60);
    expect(anchoPdf(con({ disposicion: "B", anchoB: 38 }))).toBe(38);
    expect(anchoPdf(con({ disposicion: "B", tamanoB: "aparte" }))).toBe(0);
    expect(anchoPdf(con({ disposicion: "A", tamanoA: "max" }))).toBe(100);
  });

  it("las tres tienen divisor y cada una recuerda su propio ancho", () => {
    expect([tieneDivisor("A"), tieneDivisor("B"), tieneDivisor("C")]).toEqual([true, true, true]);
    expect(conAncho(con({ disposicion: "A" }), 5).anchoA).toBe(25);
    expect(conAncho(con({ disposicion: "B" }), 99).anchoB).toBe(75);
    expect(conAncho(con({ disposicion: "B" }), 52.4)).toMatchObject({ anchoA: 45, anchoB: 52, anchoC: 50 });
    expect(conAncho(con({ disposicion: "C" }), 30)).toMatchObject({ anchoA: 45, anchoB: 45, anchoC: 30 });
    expect(anchoPdf(con({ disposicion: "C", anchoC: 62 }))).toBe(62);
  });

  it("lee lo guardado y descarta lo raro", () => {
    expect(leerEstadoFicha(null)).toEqual(ESTADO_FICHA_INICIAL);
    expect(leerEstadoFicha("no es json")).toEqual(ESTADO_FICHA_INICIAL);
    expect(leerEstadoFicha(JSON.stringify({ disposicion: "Z", tamanoC: "gigante" }))).toEqual(ESTADO_FICHA_INICIAL);
    expect(leerEstadoFicha(JSON.stringify({ disposicion: "A", tamanoA: "min", anchoA: 300 }))).toEqual({
      ...ESTADO_FICHA_INICIAL,
      disposicion: "A",
      tamanoA: "min",
      anchoA: 75,
    });
  });

  it("los antiguos tamaños ⅓ ½ ⅔ de C pasan a la mitad fija", () => {
    for (const t of ["t1", "t2", "t3"]) {
      expect(leerEstadoFicha(JSON.stringify({ disposicion: "C", tamanoC: t })).tamanoC).toBe("normal");
    }
  });

  it("la ventana aparte no se recuerda tras reiniciar: vuelve acoplado", () => {
    const e = leerEstadoFicha(JSON.stringify({ disposicion: "B", tamanoB: "aparte", tamanoA: "aparte" }));
    expect(e.tamanoB).toBe("normal");
    expect(e.tamanoA).toBe("normal");
  });
});
