---
id: LOC-09
titulo: El PDF de la matrícula en Local
zona: LOC
tipo: procedimiento
efectos: [nube, deshacer, soloAdmin]
donde: "Local › ficha › Gestión Local"
quiero: [pdf en local, "ver pdf", "ver pdf en linea", "añadir documento en local", "quitar hojas", "deshacer pdf", "versiones del pdf", "pdf de matricula"]
relacionados: [SOL-12, FAQ-02, FAQ-13]
revisado: 1.43.0
---
El PDF de cada matrícula está en el bloque **Gestión Local**, al final de la ficha. Ese bloque está cerrado al abrir la ficha.

:::pasos
1. Abre la ficha y despliega **Gestión Local**.
   Si pone «PDF listo», el PDF ya está en este equipo.
2. Pulsa **«Ver PDF en línea»** para verlo dentro de la ficha. «Ocultar visor PDF» lo cierra.
3. Con las herramientas de encima puedes **Añadir documento**, **Quitar hojas**, **Enviar al alumno** y **Deshacer último cambio**.
   Funcionan igual que en Solicitudes ([SOL-12](#SOL-12)).
:::

## A dónde va cada cambio

- Si la matrícula **está en la nube**, el PDF nuevo se sube en el momento: «Guardar y subir a la nube».
- Si es **solo de este equipo** (una ampliación antigua que nunca se subió), se guarda aquí y sube con «Subir a la nube»: «Guardar en este equipo».

## Versiones para deshacer

Antes de cada cambio se guarda la versión anterior **en este equipo**. Se conservan las **3 últimas**.

En Gestión Local también ves cuándo se guardó en local, la última modificación y el identificador de la nube.

:::problema
**Síntoma:** el PDF tiene una hoja con «ERROR DESCARGA».

**Qué hacer:** [FAQ-02](#FAQ-02).
:::
