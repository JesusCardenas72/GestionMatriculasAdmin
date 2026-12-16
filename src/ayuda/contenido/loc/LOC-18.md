---
id: LOC-18
titulo: Vincular la matrícula real con su fantasma
zona: LOC
tipo: procedimiento
efectos: [equipo, deshacer, soloAdmin]
donde: "Local › ficha › Datos Personales › «Sustituye al alumno fantasma»"
quiero: [vincular fantasma, "sustituye a", "vincular alumno fantasma", "alumno real", "heredar horario", vinculado, sustituido, discrepancia, "romper relacion"]
relacionados: [HOR-03, HOR-08, HOR-05, LOC-02]
revisado: 1.43.0
---
Un **alumno fantasma** es una plaza que se crea en Horarios antes de que llegue la matrícula real ([HOR-03](#HOR-03)). Cuando llega, se vinculan para que la matrícula real **herede su horario**.

:::pasos
1. Abre en Local la ficha de la matrícula **real**.
2. Despliega **Datos Personales**.
3. Debajo de Provincia, en **«Sustituye al alumno fantasma»**, elige el fantasma.
   Salen los fantasmas pendientes del mismo instrumento; primero los del mismo curso.
4. El fantasma pasa a **Vinculado**.
5. La próxima vez que generes el Excel de horarios, pasa a **Sustituido** y la matrícula real hereda su horario ([HOR-05](#HOR-05)).
:::

:::aviso nota Solo en unas fechas
El desplegable solo aparece dentro del rango «Mostrar selector desde … hasta» de Horarios › 1 · Preparar ([HOR-08](#HOR-08)). Un vínculo ya hecho se ve siempre.
:::

## Deshacer

- Junto al fantasma vinculado, el botón **«Romper la relación con este alumno»** lo devuelve a «pendiente».
- Si ya estaba sustituido, el botón **«Deshacer sustitución»** lo revierte.

## Discrepancia

Si el nombre del fantasma no coincide con el de la matrícula real, sale un aviso de **discrepancia**: puede que se haya emparejado a otra persona. Revísalo. Si está bien, el botón del aviso lo oculta.

El filtro **Sustitución** de la lista muestra Pendientes, Vinculados, Sustituidos, Sin Estado o Discrepancia ([LOC-02](#LOC-02)).
