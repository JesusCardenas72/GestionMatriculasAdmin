import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MatriculaLocal } from "../api/types";
import { clavePago, hoyIso, type PagosFraccionados } from "../utils/pagosFraccionados";

const key = (curso: string) => ["pagosFraccionados", curso] as const;

/**
 * Marcas del 2.º pago (pago fraccionado) del curso. Solo en este equipo:
 * `cursos/pagos-fraccionados-AA-AA.json`, que entra en la copia de seguridad.
 */
export function usePagosFraccionados(curso: string) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: key(curso),
    queryFn: () => window.adminAPI.pagosFraccionados.obtener(curso),
    enabled: !!curso,
  });

  const marcarMut = useMutation({
    mutationFn: async ({ m, pagado, fecha }: { m: Pick<MatriculaLocal, "rowId" | "localId">; pagado: boolean; fecha?: string }) => {
      const api = window.adminAPI.pagosFraccionados;
      if (pagado) {
        return api.marcar(curso, clavePago(m), { fecha: fecha ?? hoyIso(), marcadoEn: new Date().toISOString() });
      }
      // Al quitarla se borra con las dos claves (por si se marcó antes de subirla).
      let todos = await api.marcar(curso, clavePago(m), null);
      if (m.rowId && todos[m.localId]) todos = await api.marcar(curso, m.localId, null);
      return todos;
    },
    onSuccess: (todos) => qc.setQueryData(key(curso), todos),
  });

  return {
    pagos: (query.data ?? {}) as PagosFraccionados,
    cargando: query.isLoading,
    marcar: (m: Pick<MatriculaLocal, "rowId" | "localId">, pagado: boolean, fecha?: string) =>
      marcarMut.mutateAsync({ m, pagado, fecha }),
    guardando: marcarMut.isPending,
  };
}
