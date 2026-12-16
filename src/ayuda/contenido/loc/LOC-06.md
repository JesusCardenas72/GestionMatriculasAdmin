---
id: LOC-06
titulo: Anular una matrícula
zona: LOC
tipo: procedimiento
efectos: [equipo, nube, deshacer, soloAdmin]
donde: "Local › ficha › Datos de Matrícula › Anulación"
quiero: [anular matricula, "dar de baja", baja, "renuncia", "anulacion", "deja el conservatorio", "quitar anulacion"]
relacionados: [LOC-07, SOL-14, LOC-19]
revisado: 1.43.0
---
Cuando un alumno renuncia a su plaza, su matrícula **se anula, no se borra**. Así queda constancia y deja de contar en listados y horarios.

:::pasos
1. Abre la ficha del alumno en Local.
2. Despliega **Datos de Matrícula**.
3. Activa el interruptor **«Anulación»**.
   La cabecera muestra «Anulada» y la tarjeta de la lista, **ANULADA**.
4. Sube el cambio: **⋮ › Subir a la Nube** ([LOC-07](#LOC-07)).
:::

## Qué cambia

- Los **informes** la separan: puedes elegir No anulados, Anulados o Ambos.
- Ya **no se puede ampliar** ([LOC-10](#LOC-10)).
- En Local, el filtro **Anul.** la muestra u oculta ([LOC-02](#LOC-02)).

## Deshacer

Desactiva el mismo interruptor y vuelve a subir.

:::aviso cuidado Anular no es borrar
**Borrar** quita la matrícula sin dejar rastro ([SOL-14](#SOL-14), [LOC-19](#LOC-19)). Para un alumno que se va, usa siempre la anulación.
:::
