---
id: LOC-09
titulo: El PDF de la matrícula en Local
zona: LOC
tipo: procedimiento
efectos: [nube, deshacer, soloAdmin]
donde: "Local › ficha › columna derecha"
quiero: [pdf en local, "ver pdf", "ver pdf en linea", "añadir documento en local", "quitar hojas", "deshacer pdf", "versiones del pdf", "pdf de matricula"]
relacionados: [SOL-12, FAQ-02, FAQ-13, INI-14]
revisado: 1.46.0
---
El PDF de cada matrícula se ve **a la derecha de la ficha**, en cuanto la abres. Si dice «Esta matrícula aún no tiene PDF en este equipo», todavía no ha llegado; aparece solo cuando termina de bajar.

:::pasos
1. Abre la ficha: el PDF sale a la derecha.
2. Para verlo más grande o más pequeño, usa los botones de su barra o {{Ctrl}}+{{→}} / {{Ctrl}}+{{←}} ([INI-14](#INI-14)).
3. Con las herramientas de encima puedes **Añadir documento**, **Quitar hojas**, **Enviar al alumno** y **Deshacer último cambio**.
   Funcionan igual que en Solicitudes ([SOL-12](#SOL-12)).
:::

## A dónde va cada cambio

- Si la matrícula **está en la nube**, el PDF nuevo se sube en el momento: «Guardar y subir a la nube».
- Si es **solo de este equipo** (una ampliación antigua que nunca se subió), se guarda aquí y sube con «Subir a la nube»: «Guardar en este equipo».

## Versiones para deshacer

Antes de cada cambio se guarda la versión anterior **en este equipo**. Se conservan las **3 últimas**.

En **Gestión local**, la línea en letra pequeña al pie de la cabecera (debajo de e-Mail's y ⋮), ves cuándo se guardó en local, la última modificación y el identificador de la nube.

:::problema
**Síntoma:** el PDF tiene una hoja con «ERROR DESCARGA».

**Qué hacer:** [FAQ-02](#FAQ-02).
:::
