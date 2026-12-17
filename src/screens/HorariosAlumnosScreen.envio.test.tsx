import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// --- Datos de prueba (ficticios) accesibles desde los factories de vi.mock ---
const H = vi.hoisted(() => {
  const matriculas = [
    { localId: "t1", apellidos: "", nombre: "PDTE. 1 — Piano EP1", esTemporal: true, temporalEstado: "pendiente", email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Piano", asignaturas: [] },
    { localId: "r1", apellidos: "García", nombre: "Ana", esTemporal: false, sustituyeATemporalId: "t1", email: "ana@example.com", ensenanzaCurso: "1º EE.PP.", especialidad: "Piano" },
    { localId: "r2", apellidos: "López", nombre: "Beto", esTemporal: false, email: "beto@example.com", ensenanzaCurso: "1º EE.PP.", especialidad: "Violín" },
    { localId: "r3", apellidos: "Ruiz", nombre: "Carlos", esTemporal: false, email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Canto" },
    // Fantasma nominal (con sufijo _Temp) ya sustituido por una matrícula real con email.
    { localId: "t2", apellidos: "Soto_Temp", nombre: "Diana_Temp", esTemporal: true, temporalEstado: "sustituido", email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Flauta", asignaturas: [] },
    { localId: "r4", apellidos: "Soto", nombre: "Diana", esTemporal: false, sustituyeATemporalId: "t2", email: "diana@example.com", ensenanzaCurso: "1º EE.PP.", especialidad: "Flauta" },
  ];
  const alumnos = [
    { clave: "k-pdte", nombre: "PDTE. 1 — Piano EP1", email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Piano", clases: [] },
    { clave: "k-ana", nombre: "García, Ana", email: "ana@example.com", ensenanzaCurso: "1º EE.PP.", especialidad: "Piano", clases: [] },
    { clave: "k-beto", nombre: "López, Beto", email: "beto@example.com", ensenanzaCurso: "1º EE.PP.", especialidad: "Violín", clases: [] },
    { clave: "k-carlos", nombre: "Ruiz, Carlos", email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Canto", clases: [] },
    // El horario sigue cargado con el nombre _Temp del fantasma sustituido.
    { clave: "k-diana", nombre: "Soto_Temp, Diana_Temp", email: "", ensenanzaCurso: "1º EE.PP.", especialidad: "Flauta", clases: [] },
  ];
  const campanyas = [
    { id: "c1", nombre: "1ª ronda", descripcion: "", fecha: "2026-06-01T10:00:00.000Z", alumnos: [{ clave: "k-beto", nombre: "López, Beto", email: "beto@example.com", estado: "ok" }] },
  ];
  return { matriculas, alumnos, campanyas };
});

vi.mock("../contexts/CursoContextProvider", () => ({ useCursoContext: () => ({ curso: "2025/2026" }) }));
vi.mock("../hooks/useLocalMatriculas", () => ({ useLocalMatriculas: () => ({ matriculas: H.matriculas }) }));
vi.mock("../contexts/AppModeProvider", () => ({ useAppMode: () => ({ isSoloLectura: false }) }));
// Comunicar › Correos lee el estado en la nube (correo de situación) y las marcas del 2.º pago.
vi.mock("../hooks/useSolicitudes", () => ({ useSolicitudes: () => ({ data: { solicitudes: [] } }) }));
vi.mock("../hooks/usePagosFraccionados", () => ({ usePagosFraccionados: () => ({ pagos: {} }) }));
// Mocks parciales: la pestaña Excel de Horarios importa otras funciones de estos
// módulos (generar el Excel, clases huérfanas…), que deben seguir existiendo.
vi.mock("../utils/horarioExcel", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/horarioExcel")>()),
  parseHorariosExcel: vi.fn().mockResolvedValue({ fileName: "horarios.xlsx", alumnos: H.alumnos, incompletas: 0 }),
  extraerCamposInforme: vi.fn().mockResolvedValue([]),
}));
vi.mock("../utils/fusionHorarios", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/fusionHorarios")>()),
  parseHorariosExcelCrudo: vi.fn().mockResolvedValue([]),
}));
vi.mock("../utils/horariosPersistencia", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/horariosPersistencia")>()),
  actualizarHorariosStore: vi.fn().mockReturnValue({ anadidas: 0, actualizadas: 0, eliminadas: 0, sinCambio: 0, snapshot: null }),
}));
vi.mock("../utils/horarioTemplate", () => ({ buildHorarioHtml: () => "" }));
vi.mock("../utils/horarioListadoTemplate", () => ({ buildListadoHtml: () => "" }));
vi.mock("../utils/horarioEmailTemplate", () => ({ buildHorarioEmailHtml: () => "" }));
vi.mock("../api/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/email")>()),
  enviarEmail: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../components/modals/HistorialHorariosModal", () => ({ HistorialHorariosModal: () => null }));
// La cabecera de filtros de Correos usa paneles redimensionables (necesitan ResizeObserver).
vi.mock("react-resizable-panels", () => ({
  Group: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Panel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Separator: () => <div />,
  useDefaultLayout: () => ({ defaultLayout: undefined, onLayoutChanged: () => {} }),
}));
vi.mock("../components/ResizableColumns", () => ({ default: ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => <div>{left}{right}</div> }));

import HorariosAlumnosScreen from "./HorariosAlumnosScreen";
import { EscenarioHorarioProvider } from "../contexts/EscenarioHorarioContext";

beforeEach(() => {
  (window as unknown as { adminAPI: unknown }).adminAPI = {
    horarios: {
      campanyas: { listar: vi.fn().mockResolvedValue(H.campanyas), guardar: vi.fn().mockResolvedValue(undefined), eliminar: vi.fn(), eliminarAlumno: vi.fn() },
      obtenerExcelPath: vi.fn().mockResolvedValue(null),
      eliminarExcelPath: vi.fn(),
      // cargarExcelRelleno es la API antigua usada por InformesScreen directamente;
      // cargarExcelHorarios usa seleccionarExcelRelleno + profesoresGuardados.
      seleccionarExcelRelleno: vi.fn().mockResolvedValue({ base64: "x", fileName: "horarios.xlsx" }),
      profesoresGuardados: vi.fn().mockResolvedValue({ path: null, profesores: [] }),
      data: { obtener: vi.fn().mockResolvedValue({ curso: "2025/2026", entries: [], snapshots: [], lastUpdated: null }), guardar: vi.fn() },
    },
    pdf: { generarBase64: vi.fn(), guardar: vi.fn(), openForPrint: vi.fn(), printHtml: vi.fn() },
    informe: { exportar: vi.fn(), seleccionarArchivo: vi.fn() },
    dialogoCorreccion: { abrir: vi.fn().mockResolvedValue(null) },
    // La pantalla se suscribe a "campaña guardada"; onGuardada devuelve la
    // función de baja que el efecto usa como limpieza.
    dialogoEnviarCampanya: { abrir: vi.fn(), onGuardada: vi.fn(() => () => {}) },
    // Sin horarios guardados la pantalla abre Excel de Horarios, cuyos apartados
    // leen la configuración y el estado del alumnado fantasma.
    temporales: {
      getConfig: vi.fn().mockResolvedValue({ fechaProgramada: null, ultimaEjecucion: null, selectorDesde: null, selectorHasta: null }),
      setConfig: vi.fn().mockResolvedValue(undefined),
      getAsistente: vi.fn().mockResolvedValue(null),
      setAsistente: vi.fn().mockResolvedValue(undefined),
    },
  };
});

/** Pinta la pantalla y espera a que termine la carga inicial. */
function pintar() {
  render(
    <EscenarioHorarioProvider>
      <HorariosAlumnosScreen config={{ urlEnviarEmail: "https://flow" } as never} />
    </EscenarioHorarioProvider>,
  );
}

/** Botón de una fase de la barra superior (su nombre empieza por el de la fase). */
const fase = (nombre: string) => screen.findByRole("button", { name: new RegExp(`^${nombre}`) });

/**
 * Sin horarios guardados la pantalla empieza en «1 · Preparar»: se carga el
 * Excel desde su apartado 3 y luego se pasa a la fase indicada.
 */
async function cargar(destino: "Revisar" | "Comunicar") {
  pintar();
  const btn = await screen.findByRole("button", { name: /Cargar Excel de horarios/i });
  await userEvent.click(btn);
  await screen.findByText(/^Cargado «horarios\.xlsx»/);
  await userEvent.click(await fase(destino));
}

describe("Horarios — fases", () => {
  it("sin horarios guardados empieza en Preparar, con las tres fases, Seguimiento aparte y el selector de carga", async () => {
    pintar();
    expect(await screen.findByRole("heading", { name: "Alumnado fantasma" })).toBeInTheDocument();
    const nav = await screen.findByRole("navigation", { name: "Fases de Horarios" });
    expect(within(nav).getAllByRole("button").map(b => b.textContent)).toEqual([
      expect.stringMatching(/^1Preparar/),
      expect.stringMatching(/^2Revisar/),
      expect.stringMatching(/^3Comunicar/),
    ]);
    // «Seguimiento» ya no es la fase 4: es un botón a la derecha, justo después de «Comprobar».
    const seguimiento = await fase("Seguimiento");
    expect(nav).not.toContainElement(seguimiento);
    expect(seguimiento.previousElementSibling?.textContent).toMatch(/Comprobar/);
    expect(screen.getByRole("button", { name: /Sin horarios cargados · Historial/ })).toBeInTheDocument();
    expect(screen.queryByText(/Cargar otro Excel/i)).not.toBeInTheDocument();
  });

  it("«Comprobar» reúne las cuatro comprobaciones; sin horarios, cobertura e integridad no se pueden usar", async () => {
    pintar();
    await userEvent.click(await screen.findByRole("button", { name: "Comprobar" }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map(i => i.textContent)).toEqual([
      expect.stringContaining("Coherencia Local ↔ Horario"),
      expect.stringContaining("Clases que se quedarían fuera del Excel"),
      expect.stringContaining("Cobertura de envíos"),
      expect.stringContaining("Integridad del documento de grupos"),
    ]);
    expect(items[2]).toBeDisabled();
    expect(items[3]).toBeDisabled();
  });

  it("«Comprobar › Cobertura de envíos» abre el informe cuando hay horarios", async () => {
    await cargar("Revisar");
    await userEvent.click(await screen.findByRole("button", { name: "Comprobar" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Cobertura de envíos/ }));
    expect(await screen.findByText(/matrículas reales \(no anuladas\)/)).toBeInTheDocument();
  });

  it("Revisar sin horarios invita a ir a Preparar", async () => {
    pintar();
    await userEvent.click(await fase("Revisar"));
    await userEvent.click(screen.getByRole("button", { name: /Ir a «1 · Preparar»/ }));
    expect(await screen.findByRole("heading", { name: "Alumnado fantasma" })).toBeInTheDocument();
  });

  it("Seguimiento muestra el historial de envíos", async () => {
    pintar();
    await userEvent.click(await fase("Seguimiento"));
    expect((await screen.findAllByText("1ª ronda")).length).toBeGreaterThan(0);
  });
});

/**
 * El envío ya no muestra un modal in-app: abre la ventana nativa
 * `dialogoEnviarCampanya.abrir(payloadJSON)`. Devuelve el payload del último
 * envío disparado para comprobar los destinatarios reales ya filtrados.
 */
function ultimoEnvio(): { destinatarios: unknown[] } {
  const abrir = (window as unknown as {
    adminAPI: { dialogoEnviarCampanya: { abrir: { mock: { calls: string[][] } } } };
  }).adminAPI.dialogoEnviarCampanya.abrir;
  expect(abrir.mock.calls.length).toBeGreaterThan(0);
  return JSON.parse(abrir.mock.calls[abrir.mock.calls.length - 1][0]);
}

describe("Revisar", () => {
  it("solo lista alumnado real y marca el estado de envío", async () => {
    await cargar("Revisar");
    expect(await screen.findByText("García, Ana")).toBeInTheDocument();
    // Beto recibió correo el 1 jun → marca "Enviado" (prueba que el histórico se cruza)
    expect(await screen.findByTitle(/Horario enviado el/i)).toBeInTheDocument();
    // La plaza fantasma pendiente (PDTE.) nunca aparece, sin necesidad de filtros.
    expect(screen.queryByText(/PDTE\. 1/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/Plaza fantasma/i)).not.toBeInTheDocument();
  });

  it("la tarjeta de un fantasma _Temp ya sustituido recoge el email del alumno real", async () => {
    await cargar("Revisar");
    // El horario sigue cargado como "Soto_Temp, Diana_Temp" pero debe mostrar el
    // email de la matrícula real (Diana Soto), nunca tratarse como fantasma.
    expect(await screen.findByText("diana@example.com")).toBeInTheDocument();
  });

  it("los filtros están a la vista con su número", async () => {
    await cargar("Revisar");
    const sinEmail = await screen.findByRole("button", { name: /^Sin email 1$/ });
    await userEvent.click(sinEmail);
    expect(sinEmail).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Ruiz, Carlos")).toBeInTheDocument();
    expect(screen.queryByText("García, Ana")).not.toBeInTheDocument();
  });
});

describe("Comunicar › Correos", () => {
  it("«Enviar a todos con email» excluye fantasmas y alumnos sin email (Ana + Beto + Diana)", async () => {
    await cargar("Comunicar");
    await userEvent.click(await screen.findByRole("button", { name: /Enviar a todos con email \(3\)/ }));
    expect(ultimoEnvio().destinatarios).toHaveLength(3);
  });

  it("«Pendientes con email» marca solo a quien falta y ya tiene email (Ana + Diana)", async () => {
    await cargar("Comunicar");
    // Esperamos a que el histórico esté cruzado (Beto marcado como enviado)
    await screen.findByTitle(/Horario enviado el/i);
    await userEvent.click(await screen.findByTitle(/aún no han recibido el horario y ya tienen email/i));
    await userEvent.click(await screen.findByRole("button", { name: /^Enviar a 2 alumnos/ }));
    expect(ultimoEnvio().destinatarios).toHaveLength(2);
  });

  it("la plaza fantasma no aparece entre los destinatarios", async () => {
    await cargar("Comunicar");
    expect(await screen.findByRole("checkbox", { name: "García, Ana" })).toBeInTheDocument();
    expect(screen.queryByText(/PDTE\. 1/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Pendientes 2$/ })).toBeInTheDocument();
  });

  it("tiene los mismos órdenes y filtros que la pestaña Local", async () => {
    await cargar("Comunicar");
    for (const nombre of ["Nombre", "NºOrden", "Especialidad", "Curso", "Rep.", "No", "2Espec", "Amplia.", "Anul.", "F. pago", "2.º pago"])
      expect(await screen.findByRole("button", { name: nombre })).toBeInTheDocument();
    // Ordenar por nombre: García, López, Ruiz, Soto (el horario _Temp de Diana sale con su nombre real).
    await userEvent.click(screen.getByRole("button", { name: "Nombre" }));
    const nombres = screen.getAllByRole("checkbox").map(c => c.getAttribute("aria-label"));
    expect(nombres).toEqual(["García, Ana", "López, Beto", "Ruiz, Carlos", "Soto, Diana"]);
    // Fantasma: No › Sí: solo quedan las plazas fantasma de Local, que no reciben correos.
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    expect(await screen.findByText("PDTE. 1 — Piano EP1")).toBeInTheDocument();
    expect(screen.queryByText("García, Ana")).not.toBeInTheDocument();
    // Ninguna fila tiene su botón «e-Mail's» (solo queda el de las marcadas, desactivado).
    expect(screen.queryAllByTitle(/^Correos para/)).toHaveLength(0);
    // Y no se pueden marcar.
    expect(screen.getByRole("checkbox", { name: "PDTE. 1 — Piano EP1" })).toBeDisabled();
  });

  it("cada matrícula tiene el menú «e-Mail's» de Local y su Horario abre el envío de ese alumno", async () => {
    await cargar("Comunicar");
    await userEvent.click(await screen.findByTitle("Correos para García, Ana"));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map(i => i.textContent)).toEqual([
      expect.stringMatching(/^Genérico/),
      expect.stringMatching(/^Situación de la matrícula/),
      expect.stringMatching(/^Horario/),
      expect.stringMatching(/^Certificado horario/),
      expect.stringMatching(/^Recordatorio 2\.º plazo/),
    ]);
    await userEvent.click(screen.getByRole("menuitem", { name: /^Horario/ }));
    expect(ultimoEnvio().destinatarios).toHaveLength(1);
  });

  it("el botón «e-Mail's» de las marcadas manda el mismo correo a todas las matrículas marcadas", async () => {
    await cargar("Comunicar");
    expect(await screen.findByRole("button", { name: /e-Mail's de las marcadas/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "García, Ana" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "López, Beto" }));
    const global = screen.getByRole("button", { name: /e-Mail's · 2 marcadas/ });
    await userEvent.click(global);
    await userEvent.click(await screen.findByRole("menuitem", { name: /^Horario/ }));
    expect(ultimoEnvio().destinatarios).toHaveLength(2);

    await userEvent.click(global);
    await userEvent.click(await screen.findByRole("menuitem", { name: /^Genérico/ }));
    const dialogo = await screen.findByRole("dialog", { name: "Correo genérico a varios alumnos" });
    expect(within(dialogo).getByRole("checkbox", { name: "García, Ana" })).toBeChecked();
    expect(within(dialogo).getByRole("checkbox", { name: "López, Beto" })).toBeChecked();
    expect(within(dialogo).getByRole("button", { name: /Enviar a 2 alumnos/ })).toBeDisabled(); // falta el mensaje
  });
});
