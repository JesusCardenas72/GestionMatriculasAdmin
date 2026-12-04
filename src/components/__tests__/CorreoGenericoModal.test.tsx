import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../api/email", async (orig) => ({
  ...(await orig<typeof import("../../api/email")>()),
  enviarEmail: vi.fn().mockResolvedValue({ ok: true }),
}));
vi.mock("../../api/cursosStore", () => ({ cursosStore: { leerPdf: vi.fn() } }));
vi.mock("../../api/solicitudes", () => ({ obtenerPDF: vi.fn() }));

import type { AppConfig } from "../../../electron/config-store";
import { enviarEmail } from "../../api/email";
import { cursosStore } from "../../api/cursosStore";
import { obtenerPDF } from "../../api/solicitudes";
import CorreoGenericoModal from "../modals/CorreoGenericoModal";

const config = { urlEnviarEmail: "https://flow", urlObtenerPdf: "https://pdf", apiKey: "k" } as unknown as AppConfig;
const matricula = {
  localId: "loc-1",
  rowId: "row-1",
  nombre: "Ana",
  apellidos: "López",
  email: "ana@x.com",
  ensenanzaCurso: "EP1",
  especialidad: "Piano",
};

function abrir() {
  render(<CorreoGenericoModal config={config} curso="26/27" matricula={matricula} onEnviado={vi.fn()} onCancel={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Mensaje"), { target: { value: "Hola" } });
}

describe("CorreoGenericoModal · PDF de la matrícula", () => {
  beforeEach(() => vi.clearAllMocks());

  it("adjunta el PDF guardado cuando se marca", async () => {
    vi.mocked(cursosStore.leerPdf).mockResolvedValue("UERG");
    abrir();
    expect(cursosStore.leerPdf).toHaveBeenCalledWith("26/27", "row-1");
    fireEvent.click(await screen.findByRole("checkbox", { name: /PDF de la matrícula/ }));
    fireEvent.click(screen.getByRole("button", { name: /Enviar correo/ }));
    await waitFor(() => expect(enviarEmail).toHaveBeenCalled());
    expect(vi.mocked(enviarEmail).mock.calls[0][1].adjuntos).toEqual([
      { Name: "Solicitud de matrícula - Ana López.pdf", ContentBytes: "UERG" },
    ]);
  });

  it("sin marcar no adjunta nada", async () => {
    vi.mocked(cursosStore.leerPdf).mockResolvedValue("UERG");
    abrir();
    await screen.findByRole("checkbox", { name: /PDF de la matrícula/ });
    fireEvent.click(screen.getByRole("button", { name: /Enviar correo/ }));
    await waitFor(() => expect(enviarEmail).toHaveBeenCalled());
    expect(vi.mocked(enviarEmail).mock.calls[0][1].adjuntos).toEqual([]);
  });

  it("si no está en el equipo, lo trae de la nube y lo deja marcado", async () => {
    vi.mocked(cursosStore.leerPdf).mockResolvedValue(null);
    vi.mocked(obtenerPDF).mockResolvedValue({ fileName: "x.pdf", mimeType: "application/pdf", contentBase64: "TlVCRQ==" });
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /Traerlo de la nube/ }));
    expect(await screen.findByRole("checkbox", { name: /PDF de la matrícula/ })).toBeChecked();
    expect(obtenerPDF).toHaveBeenCalledWith(config, "row-1");
  });
});
