---
id: LOC-17
titulo: Marcar el 2.º pago y filtrar por forma de pago
zona: LOC
tipo: procedimiento
efectos: [equipo, deshacer, soloAdmin]
donde: "Local › ficha › «2.º pago pendiente» (arriba a la derecha)"
quiero: [segundo pago, "informe pago fraccionado", "cuanto ha pagado", "primer pago", "2 pago", "ha pagado", "marcar pago", "pago fraccionado", "quien no ha pagado", "forma de pago", becado, "solicita beca"]
relacionados: [LOC-16, LOC-02]
revisado: 1.48.0
---
Las matrículas con **Pago Fraccionado** tienen, arriba a la derecha de la ficha, junto a «Forma de Pago», un botón para el **2.º pago**.

## Marcar que ha pagado

:::pasos
1. Abre la ficha. Arriba a la derecha pone **«2.º pago pendiente»**.
2. Púlsalo. Queda marcado como pagado **con la fecha de hoy**.
3. Si pagó otro día, cambia la fecha en el propio botón.
:::

Para quitar la marca, pulsa la aspa del botón y confirma «¿Quitar el 2.º pago?». Vuelve a quedar pendiente.

## Ver quién falta

- El filtro **2.º pago** de la lista cambia entre **Pendientes** y **Pagados**, con cuántos hay de cada ([LOC-02](#LOC-02)).
- El filtro **F. pago** muestra Pago total, Sol. beca, Becado o Fraccionado.
- En **Informes**, el informe **«Pago fraccionado»** lista a todos los de pago fraccionado con el **importe del 1.er pago**, el **importe del 2.º pago** y la **situación del 2.º pago**: «2.º pago pendiente» o «2.º pago» con la fecha en que se marcó (por ejemplo, «2.º pago 09/12/2026»).
  Los importes se calculan como en el formulario web (con la familia numerosa general; la matrícula de honor no se guarda y no se descuenta). La apertura de expediente se suma en 1.º de Elemental y de Profesional.
  Las mismas columnas, y también «Pagado 2.º plazo» y «Fecha 2.º pago», se pueden añadir a cualquier informe.

:::aviso equipo Solo en este equipo
La marca no se sube a la nube: queda en este ordenador. Viaja en la **copia de seguridad** con las matrículas del curso, y sobrevive a «Descargar de la nube».
:::
