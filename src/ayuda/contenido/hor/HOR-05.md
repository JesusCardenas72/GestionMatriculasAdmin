---
id: HOR-05
titulo: Generar el Excel de horarios para el profesorado
zona: HOR
tipo: procedimiento
efectos: [equipo]
donde: "Horarios › 1 · Preparar › 2 · Generar el Excel"
quiero: [generar excel, "excel de horarios", "excel para el profesorado", "generar excel actualizado", "fusionar horarios", "sustituir fantasmas"]
relacionados: [HOR-03, HOR-07, HOR-08, HOR-18]
revisado: 1.41.0
---
:::pasos
1. En **Horarios › 1 · Preparar**, apartado **2 · Generar el Excel**, pulsa **«Generar Excel»**.
   Si ya hay horarios cargados, el botón dice «Generar Excel actualizado»: es lo mismo.
2. Elige un informe guardado **«Por asignaturas»**.
3. Comprueba que está cargada la lista de profesorado (pestaña Profesorado, [PRO-02](#PRO-02)).
4. Guarda el Excel y repártelo al profesorado.
   Los alumnos fantasma salen con fondo naranja; el profesorado rellena profesor, aula, día y horas con desplegables.
:::

## Sustituye y fusiona de una vez

Cada vez que generas el Excel:

- Los alumnos fantasma que ya tengan una **matrícula real vinculada** (en Local) se **sustituyen** por ella, que **hereda su horario**.
- Las clases que ya rellenó el profesorado se **conservan intactas**.
- Los horarios que la app ya conoce se rellenan solos (la app los **recuerda**, por curso escolar).

No hay un paso aparte de «ejecutar» ni de «fusionar».

:::problema
**Síntoma:** el alumno real no hereda el horario del fantasma.

**Por qué:** no se vinculó la matrícula real con su alumno fantasma antes de generar el Excel.

**Qué hacer:** vincúlalo en Local ([HOR-08](#HOR-08)) y vuelve a generar el Excel.
:::

:::problema
**Síntoma:** el Excel sale con profesores que ya no están en el centro.

**Por qué:** se dio de baja el nombre pero las clases guardadas siguen con el profesor antiguo.

**Qué hacer:** usa Profesorado › «Sustituir titular» indicando quién sale y quién entra ([PRO-05](#PRO-05)).
:::

:::problema
**Síntoma:** «No se ha cargado la lista de profesores».

**Por qué:** falta la lista del profesorado.

**Qué hacer:** cárgala en la pestaña Profesorado con «Cargar lista» ([PRO-02](#PRO-02)).
:::
