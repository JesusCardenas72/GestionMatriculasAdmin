import { describe, expect, it } from "vitest";
import { buildCorreoGenericoHtml } from "./emailsAlumno";
import {
  ICONOS_CORREO,
  TEMAS_CORREO,
  TODOS_LOS_ICONOS,
  mismoTitulo,
  ordenarPlantillas,
  sanearPlantilla,
  temaCorreo,
  type PlantillaCorreo,
} from "./temasCorreo";

const base = {
  nombre: "Lucía",
  apellidos: "Ejemplo",
  ensenanzaCurso: "EP1",
  especialidad: "Piano",
  titulo: "Aviso",
  mensaje: "Hola",
  conFicha: true,
};

describe("temas del correo", () => {
  it("hay 10 colores, con ids distintos y todos los tonos en hexadecimal", () => {
    expect(TEMAS_CORREO).toHaveLength(10);
    expect(new Set(TEMAS_CORREO.map((t) => t.id)).size).toBe(10);
    for (const t of TEMAS_CORREO) {
      for (const c of [t.oscuro, t.medio, t.claro, t.fondo, t.borde, t.textoCabecera]) {
        expect(c).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it("un id desconocido vuelve al azul de siempre", () => {
    expect(temaCorreo("no-existe").id).toBe("azul");
    expect(temaCorreo(undefined).id).toBe("azul");
  });

  it("el catálogo cubre los temas de la app y no repite iconos dentro de un grupo", () => {
    const grupos = ICONOS_CORREO.map((g) => g.grupo).join(" | ");
    for (const tema of ["Matrícula", "Clases", "documentación", "Requerimiento", "tasas", "docente", "2.ª especialidad", "Ampliación"]) {
      expect(grupos).toContain(tema);
    }
    for (const g of ICONOS_CORREO) {
      expect(new Set(g.iconos.map((i) => i.emoji)).size).toBe(g.iconos.length);
    }
    expect(TODOS_LOS_ICONOS.length).toBeGreaterThan(40);
  });
});

describe("buildCorreoGenericoHtml con color e icono", () => {
  it("sin elegir nada sale como siempre: azul y ✉️", () => {
    const html = buildCorreoGenericoHtml(base);
    expect(html).toContain("#1e3a8a");
    expect(html).toContain("✉️");
  });

  it("usa los tonos del color elegido en cabecera, ficha y pie, y el icono elegido", () => {
    const verde = temaCorreo("verde");
    const html = buildCorreoGenericoHtml({ ...base, tema: "verde", icono: "🎹" });
    expect(html).toContain(`linear-gradient(135deg,${verde.oscuro} 0%,${verde.medio} 55%,${verde.claro} 100%)`);
    expect(html).toContain(`background:${verde.fondo};border:1.5px solid ${verde.borde}`);
    expect(html).toContain("🎹");
    expect(html).not.toContain("#1e3a8a");
    expect(html).not.toContain("✉️</span>");
  });

  it("escapa un icono con HTML", () => {
    const html = buildCorreoGenericoHtml({ ...base, icono: "<b>" });
    expect(html).toContain("&lt;b&gt;");
  });
});

describe("plantillas", () => {
  const p = (titulo: string): PlantillaCorreo => ({
    id: titulo, titulo, asunto: "", mensaje: "", conFicha: true, tema: "azul", icono: "✉️", actualizada: "",
  });

  it("el título se compara sin mayúsculas ni espacios de más", () => {
    expect(mismoTitulo("  Falta  documentación ", "falta documentación")).toBe(true);
    expect(mismoTitulo("Horario", "Horarios")).toBe(false);
  });

  it("se ordenan por título", () => {
    expect(ordenarPlantillas([p("Tasas"), p("ampliación"), p("Horario")]).map((x) => x.titulo)).toEqual([
      "ampliación", "Horario", "Tasas",
    ]);
  });

  it("sanear descarta las que no tienen título y repara color e icono", () => {
    expect(sanearPlantilla({ titulo: "  " })).toBeNull();
    expect(sanearPlantilla(null)).toBeNull();
    const s = sanearPlantilla({ id: "a", titulo: "Aviso", tema: "fucsia", icono: "", conFicha: false });
    expect(s).toMatchObject({ id: "a", titulo: "Aviso", tema: "azul", icono: "✉️", conFicha: false, asunto: "", mensaje: "" });
  });
});
