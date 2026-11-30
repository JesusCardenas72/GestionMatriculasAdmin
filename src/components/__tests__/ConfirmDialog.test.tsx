import { fireEvent, render, screen } from "@testing-library/react";
import ConfirmDialog from "../ConfirmDialog";

function abrir(textoConfirmacion?: string) {
  const onConfirm = vi.fn();
  render(
    <ConfirmDialog
      open
      title="Deshacer ampliación"
      message="Se borrará la ampliación."
      confirmLabel="Sí, deshacer ampliación"
      tone="danger"
      textoConfirmacion={textoConfirmacion}
      onConfirm={onConfirm}
      onCancel={() => {}}
    />,
  );
  return onConfirm;
}

describe("ConfirmDialog", () => {
  it("sin palabra de confirmación basta con pulsar el botón", () => {
    const onConfirm = abrir();
    fireEvent.click(screen.getByRole("button", { name: "Sí, deshacer ampliación" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("con palabra de confirmación no deja confirmar hasta escribirla", () => {
    const onConfirm = abrir("DESHACER");
    const boton = screen.getByRole("button", { name: "Sí, deshacer ampliación" });
    expect(boton).toBeDisabled();

    const campo = screen.getByLabelText("Escribe DESHACER para confirmar");
    fireEvent.change(campo, { target: { value: "desha" } });
    fireEvent.keyDown(campo, { key: "Enter" });
    expect(boton).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.change(campo, { target: { value: " deshacer " } });
    expect(boton).toBeEnabled();
    fireEvent.click(boton);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
