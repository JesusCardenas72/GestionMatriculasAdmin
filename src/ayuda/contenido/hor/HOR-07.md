---
id: HOR-07
titulo: Cargar el Excel relleno por el profesorado
zona: HOR
tipo: procedimiento
efectos: [equipo, deshacer]
donde: "Horarios › 1 · Preparar › 3 · Cargar el Excel relleno"
quiero: [cargar excel, "cargar excel de horarios", "excel relleno", "importar horarios", "faltan horarios"]
relacionados: [HOR-05, HOR-18, HOR-03]
revisado: 1.41.0
---
Cuando el profesorado te devuelva el Excel relleno:

:::pasos
1. Ve a **Horarios › 1 · Preparar**, apartado **3 · Cargar el Excel relleno**.
2. Pulsa **«Cargar Excel de horarios»** y elige el archivo.
3. Si hay valores que no están en las listas (un profesor sin ficha, un aula escrita a mano…), la app te pide corregirlos antes de guardar.
4. Ponle **nombre** a la carga en el Historial de horarios (por ejemplo «1.ª ronda Piano») para saber qué asignaturas llevaba.
:::

:::aviso cuidado Lo cargado sustituye a lo guardado
Los horarios del Excel **pasan a ser los guardados**: lo que no venga en él se quita. El estado anterior se conserva en el historial y se puede restaurar ([HOR-18](#HOR-18)). Por eso conviene cargar siempre el **Excel completo**, no uno parcial.
:::

Puedes repetir el ciclo: cada nuevo Excel relleno se añade al historial sin borrar lo anterior.

## Y después

El envío de horarios por correo se hace en **Horarios › 3 · Comunicar › Correos** (filtros «Pendientes» y «Nuevos», y el atajo «Nuevos sin enviar»). Lo ya enviado se consulta en **4 · Seguimiento**.

:::problema
**Síntoma:** creo que faltan horarios que ya tenía.

**Por qué:** quizá cargaste un Excel parcial o antiguo, o restauraste un estado anterior.

**Qué hacer:** abre el Historial de horarios y restaura el estado de la fecha que quieras ([HOR-18](#HOR-18)).
:::
