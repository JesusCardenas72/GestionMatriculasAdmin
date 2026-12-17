---
id: HOR-07
titulo: Cargar el Excel relleno por el profesorado
zona: HOR
tipo: procedimiento
efectos: [equipo, deshacer]
donde: "Horarios › 1 · Preparar › 3 · Cargar el Excel relleno"
quiero: [cargar excel, "cargar excel de horarios", "excel relleno", "importar horarios", "faltan horarios"]
relacionados: [HOR-05, HOR-18, HOR-03]
revisado: 1.45.0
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

El envío de horarios por correo se hace en **Horarios › 3 · Comunicar › Correos** (filtros «Pendientes» y «Nuevos», y el atajo «Nuevos sin enviar»). Allí están todas las matrículas de Local, con los mismos filtros y órdenes que la pestaña Local (arriba, en dos columnas: a la izquierda el buscador con Curso y Especialidad; a la derecha la cápsula de órdenes y filtros, el filtro de envío del horario y las acciones; el separador del medio se arrastra para dar más ancho a un lado), y cada una tiene su botón **«e-Mail's»** con los mismos correos que la ficha (Genérico, Situación de la matrícula, Horario y Certificado horario). Para mandar lo mismo a varias, márcalas y usa **«e-Mail's · N marcadas»**, junto a «Marcar estos»: el Genérico se escribe una vez y cada alumno recibe su propio correo; la Situación y el Certificado se abren uno detrás de otro. Lo ya enviado se consulta con el botón **«Seguimiento»**, a la derecha de la barra, junto a «Comprobar».

:::problema
**Síntoma:** creo que faltan horarios que ya tenía.

**Por qué:** quizá cargaste un Excel parcial o antiguo, o restauraste un estado anterior.

**Qué hacer:** abre el Historial de horarios y restaura el estado de la fecha que quieras ([HOR-18](#HOR-18)).
:::
