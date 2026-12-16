---
id: HOR-08
titulo: Del fantasma al alumno real (vincular en Local)
zona: HOR
tipo: procedimiento
efectos: [equipo]
donde: "Local › ficha › Datos Personales › Sustituye al alumno fantasma"
quiero: [vincular fantasma, "sustituye al alumno fantasma", "alumno real", "el desplegable no aparece", "heredar horario"]
relacionados: [HOR-03, HOR-04, HOR-05]
revisado: 1.43.0
---
:::pasos
1. Abre la ficha de la matrícula en **Local**.
2. Despliega **Datos Personales**.
3. Al final, **debajo de Provincia**, está el desplegable **«Sustituye al alumno fantasma»**.
4. Elige el alumno fantasma.
   Muestra los fantasmas pendientes del mismo instrumento, de cualquier curso; primero los del mismo curso.
:::

El alumno fantasma pasa a **Vinculado**. Se convierte en **Sustituido** la próxima vez que generes el Excel ([HOR-05](#HOR-05)): entonces la matrícula real hereda su horario.

:::aviso nota Solo en unas fechas
El selector solo aparece dentro del **rango de fechas** fijado en 1 · Preparar › «Sustitución por alumnado real» («Mostrar selector desde … hasta»). Fuera de ese rango no se muestra.
:::

:::problema
**Síntoma:** el desplegable no aparece en Local.

**Por qué:** la fecha de hoy está fuera del rango, o no hay alumnos fantasma pendientes de ese instrumento.

**Qué hacer:** revisa el rango «Mostrar selector desde … hasta» y la especialidad del fantasma; créalo si falta ([HOR-04](#HOR-04)).
:::
