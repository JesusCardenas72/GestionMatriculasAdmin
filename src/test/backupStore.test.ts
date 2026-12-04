import { describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Directorio temporal que hará de `userData` durante las pruebas.
const { userDataDir } = vi.hoisted(() => {
  const nodePath = require("node:path");
  const nodeOs = require("node:os");
  return { userDataDir: nodePath.join(nodeOs.tmpdir(), `gmbackup-test-${Date.now()}`) };
});

vi.mock("electron", () => ({
  app: {
    getPath: () => userDataDir,
    getVersion: () => "1.3.0",
  },
}));

import {
  crearBackup,
  restaurarBackup,
  leerManifest,
  listarContenidoDisponible,
  limpiarRespaldosPrevios,
} from "../../electron/backup-store";

function escribirJson(rel: string, data: unknown): void {
  const full = path.join(userDataDir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(data), "utf-8");
}

function leerJson<T>(rel: string): T {
  return JSON.parse(fs.readFileSync(path.join(userDataDir, rel), "utf-8")) as T;
}

beforeEach(() => {
  // Empezar de cero cada test.
  fs.rmSync(userDataDir, { recursive: true, force: true });
  fs.mkdirSync(userDataDir, { recursive: true });
});

afterAll(() => {
  fs.rmSync(userDataDir, { recursive: true, force: true });
});

describe("backup-store", () => {
  it("crea un ZIP con manifest válido y lo vuelve a leer", async () => {
    escribirJson("informes-presets.json", [{ id: "a" }, { id: "b" }]);
    const zip = path.join(userDataDir, "copia.gmbackup");

    const resumen = await crearBackup({ presets: true }, zip);
    expect(fs.existsSync(zip)).toBe(true);
    expect(resumen.presets).toBe(2);

    const manifest = await leerManifest(zip);
    expect(manifest.tipo).toBe("gestion-matriculas-backup");
    expect(manifest.formatoVersion).toBe(1);
    expect(manifest.incluyeCredenciales).toBe(false);
    expect(manifest.seleccion.presets).toBe(true);
  });

  it("rechaza un archivo que no es una copia válida", async () => {
    const malo = path.join(userDataDir, "no-es-zip.gmbackup");
    fs.writeFileSync(malo, "esto no es un zip", "utf-8");
    await expect(leerManifest(malo)).rejects.toThrow();
  });

  it("restaura presets en modo reemplazar (ida y vuelta exacta)", async () => {
    const original = [{ id: "a", nombre: "Uno" }, { id: "b", nombre: "Dos" }];
    escribirJson("informes-presets.json", original);
    const zip = path.join(userDataDir, "copia.gmbackup");
    await crearBackup({ presets: true }, zip);

    // El usuario cambia los presets locales…
    escribirJson("informes-presets.json", [{ id: "z", nombre: "Otro" }]);

    await restaurarBackup(zip, { presets: true }, "reemplazar");
    expect(leerJson("informes-presets.json")).toEqual(original);
  });

  it("fusiona matrículas sin duplicar ni pisar las existentes", async () => {
    escribirJson("cursos/cursos-conocidos.json", [
      { curso: "25/26", totalRegistros: 1, archivadoEn: null, ultimaModificacion: "x" },
    ]);
    escribirJson("cursos/matriculas-25-26.json", [{ localId: "x" }]);
    const zip = path.join(userDataDir, "copia.gmbackup");
    await crearBackup({ matriculas: { cursos: ["25/26"], conPdfs: false } }, zip);

    // Tras la copia, las matrículas locales cambian a otra distinta.
    escribirJson("cursos/matriculas-25-26.json", [{ localId: "y" }]);

    await restaurarBackup(zip, { matriculas: { cursos: ["25/26"], conPdfs: false } }, "fusionar");

    const merged = leerJson<{ localId: string }[]>("cursos/matriculas-25-26.json");
    expect(merged.map((r) => r.localId).sort()).toEqual(["x", "y"]);

    // El índice refleja el nuevo total.
    const indice = leerJson<{ curso: string; totalRegistros: number }[]>("cursos/cursos-conocidos.json");
    expect(indice.find((c) => c.curso === "25/26")?.totalRegistros).toBe(2);
  });

  describe("profesorado", () => {
    const ficha = (nombre: string) => ({
      id: nombre.toLowerCase(),
      apellidosNombre: nombre,
      especialidad: "Piano",
      unidad: "",
      telefono: "",
      email: `${nombre.toLowerCase()}@x.es`,
      departamento: "",
      cargo: "",
      activo: true,
      sustitucion: null,
    });
    type Store = {
      profesores: { apellidosNombre: string; activo: boolean }[];
      grupos: { claustro: { incluidos: string[]; excluidos: string[] }; ccp: { incluidos: string[]; excluidos: string[] } };
      actualizado: string | null;
      origenArchivo: string | null;
    };

    it("guarda y restaura lo mismo que «Exportar JSON» (bajas, Claustro y CCP, última carga)", async () => {
      const original = {
        version: 1,
        profesores: [ficha("Ana"), { ...ficha("Luis"), activo: false }],
        grupos: {
          claustro: { incluidos: ["luis"], excluidos: [] },
          ccp: { incluidos: [], excluidos: ["ana"] },
        },
        actualizado: "2026-09-01T10:00:00.000Z",
        origenArchivo: "profesorado.xlsx",
      };
      escribirJson("profesorado.json", original);
      const zip = path.join(userDataDir, "copia.gmbackup");
      await crearBackup({ profesorado: true }, zip);

      // El usuario lo cambia todo después de la copia…
      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Otro")],
        grupos: { claustro: { incluidos: [], excluidos: ["otro"] }, ccp: { incluidos: [], excluidos: [] } },
        actualizado: null,
        origenArchivo: null,
      });

      await restaurarBackup(zip, { profesorado: true }, "reemplazar");
      const r = leerJson<Store>("profesorado.json");
      expect(r.profesores.map((p) => [p.apellidosNombre, p.activo])).toEqual([
        ["Ana", true],
        ["Luis", false],
      ]);
      expect(r.grupos).toEqual(original.grupos);
      expect(r.actualizado).toBe(original.actualizado);
      expect(r.origenArchivo).toBe(original.origenArchivo);
    });

    it("al fusionar conserva los retoques del equipo y añade solo los que faltan", async () => {
      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana"), ficha("Luis")],
        grupos: {
          claustro: { incluidos: ["ana", "luis"], excluidos: [] },
          ccp: { incluidos: [], excluidos: [] },
        },
        actualizado: null,
        origenArchivo: null,
      });
      const zip = path.join(userDataDir, "copia.gmbackup");
      await crearBackup({ profesorado: true }, zip);

      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana")],
        grupos: {
          claustro: { incluidos: [], excluidos: ["ana"] },
          ccp: { incluidos: ["ana"], excluidos: [] },
        },
        actualizado: null,
        origenArchivo: null,
      });

      await restaurarBackup(zip, { profesorado: true }, "fusionar");
      const r = leerJson<Store>("profesorado.json");
      expect(r.profesores.map((p) => p.apellidosNombre)).toEqual(["Ana", "Luis"]);
      // «ana» ya tenía retoque en el equipo (manda); «luis» entra desde la copia.
      expect(r.grupos.claustro).toEqual({ incluidos: ["luis"], excluidos: ["ana"] });
      expect(r.grupos.ccp).toEqual({ incluidos: ["ana"], excluidos: [] });
    });

    const horario = (dia: string) => ({
      tramos: { TIAL: { dia, horario: "15-16h" } },
      apoyo: [{ actividad: "Apoyo orquesta", aula: "AUDI", dia: "Lunes", horario: "19-20" }],
      archivo: "PI-ANA.pdf",
      archivoModificado: "2026-09-10T08:00:00.000Z",
      importado: "2026-09-11T08:00:00.000Z",
    });
    type ConComplementario = {
      complementario: Record<
        string,
        { carpeta: string | null; porProfesor: Record<string, ReturnType<typeof horario>>; ignorados: string[] }
      >;
    };

    it("guarda y restaura el horario complementario de cada profesor", async () => {
      const complementario = {
        "26/27": { carpeta: "C:/pdf", porProfesor: { ana: horario("Viernes") }, ignorados: ["otro.pdf"] },
      };
      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana")],
        grupos: { claustro: { incluidos: [], excluidos: [] }, ccp: { incluidos: [], excluidos: [] } },
        actualizado: null,
        origenArchivo: null,
        complementario,
      });
      expect(listarContenidoDisponible().horariosComplementarios).toBe(1);
      const zip = path.join(userDataDir, "copia.gmbackup");
      await crearBackup({ profesorado: true }, zip);

      // Después de la copia se borra…
      escribirJson("profesorado.json", { version: 1, profesores: [ficha("Ana")], complementario: {} });

      await restaurarBackup(zip, { profesorado: true }, "reemplazar");
      expect(leerJson<ConComplementario>("profesorado.json").complementario).toEqual(complementario);
    });

    it("al fusionar, el horario complementario del equipo manda y entra el que falta", async () => {
      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana"), ficha("Luis")],
        complementario: {
          "26/27": { carpeta: "C:/pdf", porProfesor: { ana: horario("Viernes"), luis: horario("Martes") }, ignorados: [] },
        },
      });
      const zip = path.join(userDataDir, "copia.gmbackup");
      await crearBackup({ profesorado: true }, zip);

      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana"), ficha("Luis")],
        complementario: {
          "26/27": { carpeta: null, porProfesor: { ana: horario("Lunes") }, ignorados: [] },
        },
      });

      await restaurarBackup(zip, { profesorado: true }, "fusionar");
      const r = leerJson<ConComplementario>("profesorado.json").complementario["26/27"];
      expect(r.porProfesor.ana.tramos.TIAL.dia).toBe("Lunes");
      expect(r.porProfesor.luis.tramos.TIAL.dia).toBe("Martes");
      expect(r.carpeta).toBe("C:/pdf");
    });

    it("una copia sin Claustro y CCP (anterior a la v1.18.2) no borra los del equipo", async () => {
      const zip = path.join(userDataDir, "copia.gmbackup");
      const JSZip = (await import("jszip")).default;
      const antigua = new JSZip();
      antigua.file(
        "manifest.json",
        JSON.stringify({ tipo: "gestion-matriculas-backup", formatoVersion: 1, seleccion: { profesorado: true } }),
      );
      antigua.file("profesorado.json", JSON.stringify({ version: 1, profesores: [ficha("Ana")], origenArchivo: null }));
      fs.writeFileSync(zip, await antigua.generateAsync({ type: "nodebuffer" }));

      const grupos = {
        claustro: { incluidos: [], excluidos: ["ana"] },
        ccp: { incluidos: ["ana"], excluidos: [] },
      };
      escribirJson("profesorado.json", {
        version: 1,
        profesores: [ficha("Ana")],
        grupos,
        actualizado: "2026-09-01T10:00:00.000Z",
        origenArchivo: "x.xlsx",
      });

      await restaurarBackup(zip, { profesorado: true }, "reemplazar");
      const r = leerJson<Store>("profesorado.json");
      expect(r.grupos).toEqual(grupos);
      expect(r.actualizado).toBe("2026-09-01T10:00:00.000Z");
    });
  });

  it("las marcas del 2.º pago viajan con las matrículas de su curso", async () => {
    escribirJson("cursos/matriculas-26-27.json", [{ localId: "x", rowId: "r1" }]);
    const p1 = { fecha: "2026-12-02", marcadoEn: "a" };
    escribirJson("cursos/pagos-fraccionados-26-27.json", { r1: p1 });
    const zip = path.join(userDataDir, "copia.gmbackup");
    await crearBackup({ matriculas: { cursos: ["26/27"], conPdfs: false } }, zip);

    // Fusionar: añade las de la copia sin pisar las del equipo.
    const p1Equipo = { fecha: "2026-12-05", marcadoEn: "b" };
    const p2 = { fecha: "2026-12-04", marcadoEn: "c" };
    escribirJson("cursos/pagos-fraccionados-26-27.json", { r1: p1Equipo, r2: p2 });
    await restaurarBackup(zip, { matriculas: { cursos: ["26/27"], conPdfs: false } }, "fusionar");
    expect(leerJson("cursos/pagos-fraccionados-26-27.json")).toEqual({ r1: p1Equipo, r2: p2 });

    // Reemplazar: quedan exactamente las de la copia.
    await restaurarBackup(zip, { matriculas: { cursos: ["26/27"], conPdfs: false } }, "reemplazar");
    expect(leerJson("cursos/pagos-fraccionados-26-27.json")).toEqual({ r1: p1 });
  });

  it("el inventario refleja lo disponible en userData", () => {
    escribirJson("informes-presets.json", [{ id: "a" }]);
    escribirJson("horarios-config.json", { profesores: ["Ana", "Luis"] });
    escribirJson("curso-context.json", { cursoSeleccionado: "25/26" });

    const inv = listarContenidoDisponible();
    expect(inv.presets).toBe(1);
    expect(inv.profesorado).toBe(2);
    expect(inv.cursoSeleccionado).toBe("25/26");
  });
});

describe("limpieza de _pre-restore", () => {
  const AHORA = new Date("2026-10-13T12:00:00.000Z");
  const dir = () => path.join(userDataDir, "_pre-restore");

  /** Crea un archivo en `_pre-restore` con una antigüedad dada en días. */
  function copiaDeHace(dias: number, nombre = `pre-restore-hace-${dias}.gmbackup`): string {
    fs.mkdirSync(dir(), { recursive: true });
    const ruta = path.join(dir(), nombre);
    fs.writeFileSync(ruta, "copia", "utf-8");
    const fecha = new Date(AHORA.getTime() - dias * 24 * 60 * 60 * 1000);
    fs.utimesSync(ruta, fecha, fecha);
    return ruta;
  }

  it("conserva solo la copia más reciente", () => {
    copiaDeHace(20);
    copiaDeHace(5);
    copiaDeHace(12);

    expect(limpiarRespaldosPrevios(AHORA)).toEqual({ borradas: 2 });
    expect(fs.readdirSync(dir())).toEqual(["pre-restore-hace-5.gmbackup"]);
  });

  it("borra también la más reciente cuando tiene más de 30 días", () => {
    copiaDeHace(31);
    copiaDeHace(45);

    expect(limpiarRespaldosPrevios(AHORA)).toEqual({ borradas: 2 });
    expect(fs.readdirSync(dir())).toEqual([]);
  });

  it("no toca la última si aún no ha cumplido 30 días", () => {
    copiaDeHace(29);

    expect(limpiarRespaldosPrevios(AHORA)).toEqual({ borradas: 0 });
    expect(fs.readdirSync(dir())).toHaveLength(1);
  });

  it("no borra otros archivos de la carpeta ni falla si no existe", () => {
    expect(limpiarRespaldosPrevios(AHORA)).toEqual({ borradas: 0 });

    copiaDeHace(90, "mi-copia-manual.gmbackup");
    copiaDeHace(90, "notas.txt");
    expect(limpiarRespaldosPrevios(AHORA)).toEqual({ borradas: 0 });
    expect(fs.readdirSync(dir()).sort()).toEqual(["mi-copia-manual.gmbackup", "notas.txt"]);
  });

  it("al restaurar, la copia nueva sustituye a las anteriores", async () => {
    escribirJson("informes-presets.json", [{ id: "a" }]);
    const zip = path.join(userDataDir, "copia.gmbackup");
    await crearBackup({ presets: true }, zip);
    const vieja = copiaDeHace(1);

    const resumen = await restaurarBackup(zip, { presets: true }, "reemplazar");

    expect(fs.existsSync(vieja)).toBe(false);
    expect(fs.readdirSync(dir())).toEqual([path.basename(resumen.respaldoPrevio!)]);
  });
});
