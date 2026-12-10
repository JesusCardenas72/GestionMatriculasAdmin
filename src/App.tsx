import { lazy, Suspense, useEffect, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { useConfig } from "./hooks/useConfig";
import { useCursosConocidos } from "./hooks/useCursosConocidos";
import { useMigracionTextoLocal } from "./hooks/useMigracionTextoLocal";
import { useAppMode } from "./contexts/AppModeProvider";
import LaunchGate from "./screens/LaunchGate";
import AdminSecretPanel from "./components/AdminSecretPanel";
import {
  AvisoReiniciar,
  AvisoSinActualizar,
  bloqueaEntrada,
  PantallaActualizacion,
  useActualizacion,
} from "./components/AvisoActualizacion";

// La pantalla de entrada (LaunchGate) arranca sola; el resto de la app se
// carga al elegir modo.
const ConfigScreen = lazy(() => import("./screens/ConfigScreen"));
const MainScreen = lazy(() => import("./screens/MainScreen"));

const cargando = (
  <div className="min-h-screen flex items-center justify-center text-[var(--tc-ink-soft)]">
    <Loader2 className="w-5 h-5 animate-spin mr-2" /> Cargando...
  </div>
);

export default function App() {
  const { modo } = useAppMode();
  const { state, save } = useConfig();
  const { cursos } = useCursosConocidos();
  useMigracionTextoLocal(cursos.map((c) => c.curso));
  const actualizacion = useActualizacion();
  const [sinEsperar, setSinEsperar] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('theme') ?? 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  if (!modo) {
    // Antes de entrar: si hay versión nueva, se espera a instalarla.
    if (bloqueaEntrada(actualizacion) && !sinEsperar) {
      return <PantallaActualizacion estado={actualizacion} onSaltar={() => setSinEsperar(true)} />;
    }
    return (
      <>
        <LaunchGate />
        <AdminSecretPanel />
        <AvisoSinActualizar estado={actualizacion} />
      </>
    );
  }

  if (state.status === "loading") {
    return cargando;
  }

  if (state.status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md p-6 bg-[var(--tc-surface)] rounded-xl shadow flex items-start gap-3 text-[var(--tc-danger-ink)]">
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <div>
            <p className="font-semibold">Error al cargar la configuracion</p>
            <p className="text-sm mt-1">{state.error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <>
        <AdminSecretPanel />
        <Suspense fallback={cargando}>
          <ConfigScreen
            initial={null}
            onSave={async (cfg) => {
              await save(cfg);
            }}
          />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <AdminSecretPanel />
      {/* Con la app abierta varios días: aviso para reiniciar e instalar. */}
      <AvisoReiniciar estado={actualizacion} />
      <Suspense fallback={cargando}>
        <MainScreen
          config={state.config}
          onConfigSave={save}
        />
      </Suspense>
    </>
  );
}
