import { useEffect } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FichaDosColumnas, { reiniciarDisposicionFichaParaPruebas, SeccionFicha } from "../FichaDosColumnas";
import { CLAVE_ALMACEN_FICHA, ESTADO_FICHA_INICIAL } from "../../utils/disposicionFicha";

const abrirVentanaAparte = vi.fn();
const cerrarVentanaAparte = vi.fn();
let alCerrarAparte: (() => void) | null = null;

function guardar(estado: object) {
  localStorage.setItem(CLAVE_ALMACEN_FICHA, JSON.stringify({ ...ESTADO_FICHA_INICIAL, ...estado }));
  reiniciarDisposicionFichaParaPruebas();
}

function ficha(pdf: React.ReactNode | null = <div>visor</div>) {
  return render(
    <FichaDosColumnas
      pdf={pdf}
      aparte={{ base64: "QUJD", titulo: "PDF de Ana" }}
      izquierda={<SeccionFicha titulo="Datos personales">campos</SeccionFicha>}
    />,
  );
}

const cuerpo = (c: HTMLElement) => c.querySelector("[data-disposicion]") as HTMLElement;

describe("FichaDosColumnas", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarDisposicionFichaParaPruebas();
    abrirVentanaAparte.mockReset();
    cerrarVentanaAparte.mockReset();
    alCerrarAparte = null;
    (window as unknown as { adminAPI: unknown }).adminAPI = {
      pdf: {
        abrirVentanaAparte,
        cerrarVentanaAparte,
        onVentanaAparteCerrada: (cb: () => void) => {
          alCerrarAparte = cb;
          return () => {
            alCerrarAparte = null;
          };
        },
      },
    };
  });
  afterEach(() => {
    delete (window as unknown as { adminAPI?: unknown }).adminAPI;
  });

  it("C: empieza a la mitad, con divisor y sin botones ⅓ ½ ⅔", () => {
    const { container } = ficha();
    expect(cuerpo(container).dataset.tamanoPdf).toBe("normal");
    expect(screen.getByTestId("ficha-panel-pdf").style.flex).toBe("0 0 50%");
    expect(screen.getByRole("separator")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "PDF a dos tercios" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Maximizar el PDF/ }));
    expect(JSON.parse(localStorage.getItem(CLAVE_ALMACEN_FICHA)!).tamanoC).toBe("max");
  });

  it("minimizar deja una franja que vuelve a abrir el PDF", () => {
    ficha();
    fireEvent.click(screen.getByRole("button", { name: /Minimizar el PDF/ }));
    expect(screen.queryByTestId("ficha-panel-pdf")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Solicitud en PDF/ }));
    expect(screen.getByTestId("ficha-panel-pdf")).toBeInTheDocument();
  });

  it("maximizar esconde los datos; Esc los devuelve", () => {
    guardar({ disposicion: "A" });
    ficha();
    fireEvent.click(screen.getByRole("button", { name: /Maximizar el PDF/ }));
    expect(screen.getByTestId("ficha-datos")).not.toBeVisible();
    expect(screen.getByRole("button", { name: /Restaurar/ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByTestId("ficha-datos")).toBeVisible();
  });

  it("Ctrl+→ y Ctrl+← cambian el tamaño, salvo escribiendo en un campo", () => {
    const { container } = ficha();
    fireEvent.keyDown(window, { key: "ArrowRight", ctrlKey: true });
    expect(cuerpo(container).dataset.tamanoPdf).toBe("max");
    fireEvent.keyDown(window, { key: "ArrowLeft", ctrlKey: true });
    fireEvent.keyDown(window, { key: "ArrowLeft", ctrlKey: true });
    expect(cuerpo(container).dataset.tamanoPdf).toBe("min");
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(window, { key: "ArrowRight", ctrlKey: true });
    expect(cuerpo(container).dataset.tamanoPdf).toBe("min");
    input.remove();
  });

  it.each(["A", "B", "C"])("%s: solo con tamaño normal aparece el divisor arrastrable", (d) => {
    guardar({ disposicion: d });
    ficha();
    expect(screen.getByRole("separator")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Maximizar el PDF/ }));
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it.each(["A", "B", "C"])("%s: el PDF va a una ventana aparte y vuelve al cerrarla", (d) => {
    guardar({ disposicion: d });
    const { container } = ficha();
    fireEvent.click(screen.getByRole("button", { name: /ventana aparte/ }));
    expect(abrirVentanaAparte).toHaveBeenCalledWith("QUJD", "PDF de Ana");
    expect(screen.queryByTestId("ficha-panel-pdf")).toBeNull();
    expect(screen.getByText("El PDF está en una ventana aparte")).toBeInTheDocument();
    act(() => alCerrarAparte?.());
    expect(cuerpo(container).dataset.tamanoPdf).toBe("normal");
    expect(screen.getByTestId("ficha-panel-pdf")).toBeInTheDocument();
  });

  it("«Volver a la ficha» cierra la ventana aparte", () => {
    guardar({ disposicion: "B", tamanoB: "normal" });
    ficha();
    fireEvent.click(screen.getByRole("button", { name: /ventana aparte/ }));
    fireEvent.click(screen.getByRole("button", { name: "Volver a la ficha" }));
    expect(cerrarVentanaAparte).toHaveBeenCalled();
  });

  it("el selector discreto cambia la disposición", () => {
    const { container } = ficha();
    fireEvent.click(screen.getByRole("button", { name: "Disposición de la ficha" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Tarjetas con divisor/ }));
    expect(cuerpo(container).dataset.disposicion).toBe("B");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("al volver de la ventana aparte el visor se monta de nuevo (para que se vea)", () => {
    vi.useFakeTimers();
    let montajes = 0;
    function Visor() {
      useEffect(() => {
        montajes++;
      }, []);
      return <div>visor</div>;
    }
    ficha(<Visor />);
    fireEvent.click(screen.getByRole("button", { name: /ventana aparte/ }));
    act(() => alCerrarAparte?.());
    const antes = montajes;
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(montajes).toBe(antes + 1);
    vi.useRealTimers();
  });

  it("cambiar de disposición con el PDF fuera lo deja en la ventana aparte", () => {
    const { container } = ficha();
    fireEvent.click(screen.getByRole("button", { name: /ventana aparte/ }));
    fireEvent.click(screen.getByRole("button", { name: "Disposición de la ficha" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Ficha y visor con divisor/ }));
    expect(cuerpo(container).dataset.disposicion).toBe("A");
    expect(cuerpo(container).dataset.tamanoPdf).toBe("aparte");
    expect(cerrarVentanaAparte).not.toHaveBeenCalled();
  });

  it("los botones del PDF empiezan con el rótulo completo", () => {
    render(
      <FichaDosColumnas
        pdf={<div>visor</div>}
        herramientas={<button>Enviar</button>}
        izquierda={<SeccionFicha titulo="Datos">campos</SeccionFicha>}
      />,
    );
    // En jsdom no hay medidas: todo «cabe», así que se queda en «largo».
    expect(document.querySelector(".herramientas-pdf")?.getAttribute("data-rotulos")).toBe("largo");
  });

  it("sin PDF (alumno fantasma) no hay panel ni botones", () => {
    ficha(null);
    expect(screen.queryByTestId("ficha-panel-pdf")).toBeNull();
    expect(screen.queryByRole("button", { name: "Disposición de la ficha" })).toBeNull();
    expect(screen.getByText("campos")).toBeInTheDocument();
  });
});
