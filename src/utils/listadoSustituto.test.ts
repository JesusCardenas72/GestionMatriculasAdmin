import { htmlListadoSustituto } from "./listadoSustituto";
import type { HorariosEntry } from "../../electron/horarios-data-store";
import type { MatriculaLocal } from "../api/types";

function entry(nombre: string, asignatura: string, prof: string, curso = "EE2"): HorariosEntry {
  return {
    key: `${nombre}|||${curso}|||piano|||${asignatura}`,
    nombreCompleto: nombre,
    ensenanzaCurso: curso,
    especialidad: "Piano",
    asignatura,
    h: { h_prof: prof, h_grupo: `${curso}-A`, h_aula: "12", h_dia1: "Lunes", h_ent1: "17:00", h_sal1: "18:00" },
    createdAt: "",
    updatedAt: "",
  };
}

const entries = [
  entry("Pérez Gil, Ana", "Lenguaje Musical", "Ortega Ruiz, Laura"),
  entry("Pérez Gil, Ana", "Coro", "Pastor Díaz, Luis"),
  entry("López Sanz, Hugo", "Coro", "ortega ruiz, laura"),
  entry("Romero Vidal, Eva", "Conjunto", "Pastor Díaz, Luis", "EP1"),
];

const matriculas = [
  { localId: "1", apellidos: "López Sanz", nombre: "Hugo", email: "HUGO@ejemplo.es", telefono: "600111222", ensenanzaCurso: "EE2", especialidad: "Piano", nOrden: null },
] as unknown as MatriculaLocal[];

/** Datos embebidos en el HTML (variable DATA del listado). */
function datos(html: string): Array<{ nombre: string; email: string; telefono: string; clases: Array<{ asignatura: string; profesor: string }> }> {
  const m = /var DATA\s*=\s*(\[.*?\]);\s*\n/s.exec(html);
  if (!m) throw new Error("sin DATA");
  return JSON.parse(m[1]);
}

describe("htmlListadoSustituto", () => {
  it("incluye solo las clases del titular, con contacto de Local, y la línea de la sustitución", () => {
    const { html, alumnos } = htmlListadoSustituto({
      entries,
      matriculas,
      curso: "26/27",
      titular: "Ortega Ruiz, Laura",
      sustituto: "Gil Moreno, Pablo",
      desde: "12/01/2027",
    });
    expect(alumnos).toBe(2);
    const d = datos(html);
    expect(d.map((a) => a.nombre).sort()).toEqual(["López Sanz, Hugo", "Pérez Gil, Ana"]);
    expect(d.flatMap((a) => a.clases.map((c) => c.asignatura)).sort()).toEqual(["Coro", "Lenguaje Musical"]);
    expect(d.find((a) => a.nombre === "López Sanz, Hugo")).toMatchObject({ email: "hugo@ejemplo.es", telefono: "600111222" });
    expect(html).toContain("Clases de Ortega Ruiz, Laura · Sustituto: Gil Moreno, Pablo (desde el 12/01/2027)");
    expect(html).toContain("Versión profesorado");
    expect(html).toContain(`var nivelesActivos = ["asignatura","curso"]`);
  });

  it("devuelve 0 alumnos si el titular no tiene clases en el horario", () => {
    const r = htmlListadoSustituto({ entries, matriculas, curso: "26/27", titular: "Nadie, Nadie", sustituto: "X" });
    expect(r.alumnos).toBe(0);
  });
});
