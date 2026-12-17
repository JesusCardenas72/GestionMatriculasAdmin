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

describe("CorreoGenericoModal · color, icono y plantillas", () => {
  const guardadas: unknown[] = [];
  beforeEach(() => {
    vi.clearAllMocks();
    guardadas.length = 0;
    vi.mocked(cursosStore.leerPdf).mockResolvedValue(null as unknown as string);
    (window as unknown as { adminAPI: unknown }).adminAPI = {
      plantillasCorreo: {
        listar: vi.fn(async () => [...guardadas]),
        guardar: vi.fn(async (p: unknown) => {
          guardadas.push(p);
        }),
        eliminar: vi.fn(),
      },
    };
  });

  it("envía con el color y el icono elegidos", async () => {
    abrir();
    fireEvent.click(screen.getByRole("radio", { name: "Verde" }));
    fireEvent.click(screen.getByRole("button", { name: /Cambiar icono/ }));
    fireEvent.click(screen.getByRole("button", { name: "Icono Piano" }));
    fireEvent.click(screen.getByRole("button", { name: /Enviar correo/ }));
    await waitFor(() => expect(enviarEmail).toHaveBeenCalled());
    const html = vi.mocked(enviarEmail).mock.calls[0][1].emailHtml;
    expect(html).toContain("#14532d");
    expect(html).toContain("🎹");
  });

  it("guarda la plantilla con el título y la vuelve a aplicar", async () => {
    abrir();
    fireEvent.change(screen.getByLabelText("Título del correo"), { target: { value: "Falta documentación" } });
    fireEvent.click(screen.getByRole("radio", { name: "Granate" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar como plantilla" }));
    await waitFor(() => expect(guardadas).toHaveLength(1));
    expect(guardadas[0]).toMatchObject({ titulo: "Falta documentación", tema: "granate", mensaje: "Hola", icono: "✉️" });

    // Otra ventana: la plantilla aparece en el desplegable y lo rellena todo.
    render(<CorreoGenericoModal config={config} curso="26/27" matricula={matricula} onEnviado={vi.fn()} onCancel={vi.fn()} />);
    const selects = await screen.findAllByLabelText("Plantilla");
    const select = selects[selects.length - 1] as HTMLSelectElement;
    await waitFor(() => expect(select.options.length).toBe(2));
    fireEvent.change(select, { target: { value: select.options[1].value } });
    const titulos = screen.getAllByLabelText("Título del correo") as HTMLInputElement[];
    expect(titulos[titulos.length - 1].value).toBe("Falta documentación");
    const mensajes = screen.getAllByLabelText("Mensaje") as HTMLTextAreaElement[];
    expect(mensajes[mensajes.length - 1].value).toBe("Hola");
  });
});
