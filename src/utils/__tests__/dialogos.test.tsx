import { act, fireEvent, render, screen } from "@testing-library/react";
import { DialogoSistema } from "../../components/DialogoSistema";
import { avisar, confirmar, partirMensaje } from "../dialogos";

// El montaje automático crearía una segunda raíz: aquí se renderiza a mano.
vi.mock("../../components/DialogoSistema", async (original) => ({
  ...(await original<typeof import("../../components/DialogoSistema")>()),
  montarDialogoSistema: vi.fn(),
}));

describe("partirMensaje", () => {
  it("usa el primer párrafo corto como título y el resto como cuerpo", () => {
    expect(partirMensaje("¿Borrar el curso?\n\nNo se puede deshacer.", "X")).toEqual({
      titulo: "¿Borrar el curso?",
      cuerpo: "No se puede deshacer.",
    });
  });

  it("una sola línea corta es solo título", () => {
    expect(partirMensaje("¿Eliminar este snapshot del historial?", "X")).toEqual({
      titulo: "¿Eliminar este snapshot del historial?",
      cuerpo: "",
    });
  });

  it("si el primer párrafo es largo o tiene varias líneas, título por defecto", () => {
    const largo = "a".repeat(130);
    expect(partirMensaje(largo, "Aviso")).toEqual({ titulo: "Aviso", cuerpo: largo });
    expect(partirMensaje("línea 1\nlínea 2", "Aviso")).toEqual({
      titulo: "Aviso",
      cuerpo: "línea 1\nlínea 2",
    });
  });

  it("quita los emojis de estado del principio", () => {
    expect(partirMensaje("✅ Configuración guardada correctamente.", "X").titulo).toBe(
      "Configuración guardada correctamente.",
    );
  });
});

describe("confirmar / avisar", () => {
  it("confirmar resuelve true al aceptar y false al cancelar", async () => {
    render(<DialogoSistema />);

    let r1!: Promise<boolean>;
    act(() => { r1 = confirmar("¿Seguro?\n\nDetalle"); });
    expect(screen.getByRole("alertdialog")).toHaveTextContent("¿Seguro?");
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await expect(r1).resolves.toBe(true);

    let r2!: Promise<boolean>;
    act(() => { r2 = confirmar("¿Otra vez?"); });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await expect(r2).resolves.toBe(false);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("Esc cancela una confirmación", async () => {
    render(<DialogoSistema />);
    let r!: Promise<boolean>;
    act(() => { r = confirmar("¿Seguro?"); });
    fireEvent.keyDown(window, { key: "Escape" });
    await expect(r).resolves.toBe(false);
  });

  it("los avisos tienen un solo botón y se muestran en orden", async () => {
    render(<DialogoSistema />);
    let a!: Promise<void>;
    let b!: Promise<void>;
    act(() => {
      a = avisar("Primero");
      b = avisar("Error al importar: falta el archivo");
    });
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Primero");
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await a;
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Error al importar");
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await b;
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("deduce el botón rojo en acciones de borrar", async () => {
    render(<DialogoSistema />);
    let r!: Promise<boolean>;
    act(() => { r = confirmar("¿Borrar la configuración guardada?"); });
    expect(screen.getByRole("button", { name: "Aceptar" })).toHaveStyle({
      background: "var(--tc-danger-ink)",
    });
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    await r;
  });
});
