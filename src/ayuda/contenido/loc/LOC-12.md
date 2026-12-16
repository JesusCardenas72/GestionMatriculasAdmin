---
id: LOC-12
titulo: Cuando llega la ampliación — el número «N,1» y el bloque morado
zona: LOC
tipo: concepto
quiero: [n,1, "numero de la ampliacion", "bloque morado", "matricula ampliada", "llega la ampliacion", "termina la espera", "dos matriculas del mismo alumno"]
relacionados: [SOL-11, LOC-10, LOC-13, FAQ-06]
revisado: 1.43.0
---
Cuando la familia se matricula por el formulario web en modo ampliación, la solicitud llega a **Pnte. Tramitación**. Al **enlazarla** con su matrícula ([SOL-11](#SOL-11)) pasan varias cosas a la vez.

## Lo que verás

- **El número «N,1».** La ampliación toma el nº de orden de la original con «,1» detrás. Si la original es la 07, la ampliación es la **07,1**.
- **«Matrícula ampliada».** La original lleva esta etiqueta en su cabecera.
- **«Ampliación de matrícula de la matrícula Nº 07 (3EP)».** La cabecera de la ampliación indica de cuál viene.
- **Bloque morado.** En las listas de Solicitudes, las dos salen juntas: arriba la ampliación y debajo la original.
- **Fin de la espera.** Si la original estaba «en espera» en este equipo, deja de estarlo sola.

## Dos matrículas, un alumno

Son **dos matrículas distintas**, cada una con sus asignaturas y su PDF. En Local, el filtro **Amplia.** muestra solo estas parejas ([LOC-02](#LOC-02)).

:::problema
**Síntoma:** la ampliación dice «Sin enlazar · Enlazar con su matrícula».

**Qué hacer:** [FAQ-06](#FAQ-06).
:::
