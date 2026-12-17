import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import { sanearPlantilla, type PlantillaCorreo } from "../src/utils/temasCorreo";

/**
 * Plantillas del correo genérico (título, asunto, mensaje, color e icono).
 * Archivo `correo-plantillas.json` en la carpeta de datos de este equipo.
 */
function storePath(): string {
  return path.join(app.getPath("userData"), "correo-plantillas.json");
}

function readAll(): PlantillaCorreo[] {
  const file = storePath();
  if (!fs.existsSync(file)) return [];
  try {
    const datos = JSON.parse(fs.readFileSync(file, "utf-8")) as unknown;
    if (!Array.isArray(datos)) return [];
    return datos.map(sanearPlantilla).filter((p): p is PlantillaCorreo => p !== null);
  } catch {
    return [];
  }
}

function writeAll(lista: PlantillaCorreo[]): void {
  fs.writeFileSync(storePath(), JSON.stringify(lista, null, 2), "utf-8");
}

export function plantillasCorreoListar(): PlantillaCorreo[] {
  return readAll();
}

/** Guarda (o sustituye, si ya existe ese id) una plantilla. */
export function plantillasCorreoGuardar(plantilla: PlantillaCorreo): void {
  const limpia = sanearPlantilla(plantilla);
  if (!limpia) throw new Error("La plantilla necesita un título.");
  const todas = readAll();
  const i = todas.findIndex((p) => p.id === limpia.id);
  if (i >= 0) todas[i] = limpia;
  else todas.push(limpia);
  writeAll(todas);
}

export function plantillasCorreoEliminar(id: string): void {
  writeAll(readAll().filter((p) => p.id !== id));
}
