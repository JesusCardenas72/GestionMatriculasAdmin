import { describe, expect, it } from "vitest";
import type { MatriculaLocal } from "../../api/types";
import { destinatariosGenerico } from "../modals/CorreoGenericoVariosModal";

// Datos inventados.
const mat = (p: Partial<MatriculaLocal> & { localId: string }): MatriculaLocal =>
  ({ nombre: "Ana", apellidos: "Gómez", email: "ana@example.com", ensenanzaCurso: "EE1", especialidad: "Piano", asignaturas: [], ...p }) as MatriculaLocal;

describe("destinatariosGenerico", () => {
  it("un correo por alumno aunque tenga dos matrículas marcadas; los que no tienen email, aparte", () => {
    const { conEmail, sinEmail } = destinatariosGenerico([
      mat({ localId: "1" }),
      mat({ localId: "2", especialidad: "Canto" }),
      mat({ localId: "3", nombre: "Luis", apellidos: "Pérez", email: "luis@example.com" }),
      mat({ localId: "4", nombre: "Eva", apellidos: "Mora", email: "" }),
    ]);
    expect(conEmail.map((d) => d.matricula.localId)).toEqual(["1", "3"]);
    expect(sinEmail.map((m) => m.localId)).toEqual(["4"]);
  });
});
