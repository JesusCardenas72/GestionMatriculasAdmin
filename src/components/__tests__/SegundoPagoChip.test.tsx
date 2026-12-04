import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SegundoPagoChip from "../SegundoPagoChip";
import { hoyIso } from "../../utils/pagosFraccionados";

describe("SegundoPagoChip", () => {
  it("pendiente: un clic lo marca como pagado hoy", () => {
    const onCambiar = vi.fn();
    render(<SegundoPagoChip situacion="pendiente" fecha={null} readOnly={false} onCambiar={onCambiar} />);
    fireEvent.click(screen.getByRole("button", { name: /2\.º pago pendiente/ }));
    expect(onCambiar).toHaveBeenCalledWith(true, hoyIso());
  });

  it("pagado: quitar la marca pide confirmación", () => {
    const onCambiar = vi.fn();
    render(<SegundoPagoChip situacion="pagado" fecha="2026-12-03" readOnly={false} onCambiar={onCambiar} />);
    fireEvent.click(screen.getByRole("button", { name: /Quitar la marca/ }));
    expect(onCambiar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sí" }));
    expect(onCambiar).toHaveBeenCalledWith(false);
  });

  it("pagado: se puede cambiar la fecha", () => {
    const onCambiar = vi.fn();
    render(<SegundoPagoChip situacion="pagado" fecha="2026-12-03" readOnly={false} onCambiar={onCambiar} />);
    fireEvent.change(screen.getByLabelText("Fecha del 2.º pago"), { target: { value: "2026-12-01" } });
    expect(onCambiar).toHaveBeenCalledWith(true, "2026-12-01");
  });

  it("en Solo Lectura solo se ve", () => {
    render(<SegundoPagoChip situacion="pendiente" fecha={null} readOnly onCambiar={vi.fn()} />);
    expect(screen.getByRole("button", { name: /2\.º pago pendiente/ })).toBeDisabled();
  });
});
