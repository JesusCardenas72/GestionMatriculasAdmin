import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MenuEmails from "../MenuEmails";

const props = () => ({
  readOnly: false,
  onSituacion: vi.fn(),
  onGenerico: vi.fn(),
  onHorario: vi.fn(),
  onCertificadoHorario: vi.fn(),
  onRecordatorioFraccionado: vi.fn(),
});

describe("MenuEmails", () => {
  it("muestra las opciones en el orden pedido", () => {
    render(<MenuEmails {...props()} />);
    fireEvent.click(screen.getByRole("button", { name: /e-Mail's/ }));
    const nombres = screen.getAllByRole("menuitem").map((b) => b.textContent);
    expect(nombres[0]).toMatch(/^Genérico/);
    expect(nombres[1]).toMatch(/^Situación de la matrícula/);
    expect(nombres[2]).toMatch(/^Horario/);
    expect(nombres[3]).toMatch(/^Certificado horario/);
    expect(nombres[4]).toMatch(/^Recordatorio 2\.º plazo/);
  });

  it("abre la opción elegida", () => {
    const p = props();
    render(<MenuEmails {...p} />);
    fireEvent.click(screen.getByRole("button", { name: /e-Mail's/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Genérico/ }));
    expect(p.onGenerico).toHaveBeenCalled();
  });

  it("en Solo Lectura solo deja el certificado", () => {
    render(<MenuEmails {...props()} readOnly />);
    fireEvent.click(screen.getByRole("button", { name: /e-Mail's/ }));
    const activos = screen.getAllByRole("menuitem").filter((b) => !(b as HTMLButtonElement).disabled);
    expect(activos.map((b) => b.textContent)).toEqual([expect.stringMatching(/^Certificado horario/)]);
  });
});
