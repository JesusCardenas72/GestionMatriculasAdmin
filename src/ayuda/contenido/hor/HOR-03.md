---
id: HOR-03
titulo: Alumnado fantasma, qué es y para qué sirve
zona: HOR
tipo: concepto
efectos: [equipo]
donde: "Horarios › 1 · Preparar"
quiero: [alumno fantasma, fantasmas, "plazas reservadas", "alumnos temporales", "PDTE", "_Temp", "orden de los horarios"]
relacionados: [HOR-04, HOR-05, HOR-08, HOR-07]
revisado: 1.41.0
---
Durante la matriculación, el profesorado necesita programar clases **antes** de que todos se hayan matriculado. Un **alumno fantasma** es una plaza reservada: sabemos que habrá un alumno de cierto curso y especialidad, aunque todavía no sepamos quién es.

Se usa una vez al año, durante la matriculación. Todo se hace en **Horarios › 1 · Preparar**, cuyos apartados van numerados en el orden en que se trabaja.

## Cómo se reconocen

- Salen en el **Excel de horarios con fondo naranja**.
- **Nunca** se suben a la nube ni generan PDF.
- Se **sustituyen** por el alumno real **sin perder el horario**.

## Sus tres estados

| Estado | Significa |
|---|---|
| Pendiente | Esperando matrícula real |
| Vinculado | Una matrícula real ya apunta a él ([HOR-08](#HOR-08)) |
| Sustituido | Al generar el Excel, la matrícula real ocupó su lugar |

## El orden correcto (chuleta)

:::pasos
1. **Apartado 1.** Crea los alumnos fantasma (a mano o importándolos) y fija el rango de fechas del selector en Local ([HOR-04](#HOR-04)).
2. **Apartado 2.** Genera el Excel de horarios para el profesorado ([HOR-05](#HOR-05)).
   Cada vez sustituye los fantasmas ya vinculados por su matrícula real, que hereda su horario.
3. **Entre medias, en Local:** vincula cada matrícula real con su alumno fantasma ([HOR-08](#HOR-08)).
4. **Apartado 3.** Carga el Excel que devuelve el profesorado ([HOR-07](#HOR-07)).
   Cada carga queda en el Historial de horarios con su nombre.
:::

:::aviso consejo El ciclo se repite
Según llegan matrículas, vuelves a vincular y a generar el Excel (apartado 2: sustituye y fusiona de una vez). Cada Excel relleno que cargues se añade al Historial de horarios.
:::

:::aviso nota Relevos de profesorado
Al empezar el curso, si hay profesores que dejan su plaza a otros, usa **Profesorado › Sustituir titular** antes de generar el Excel ([PRO-05](#PRO-05)).
:::
