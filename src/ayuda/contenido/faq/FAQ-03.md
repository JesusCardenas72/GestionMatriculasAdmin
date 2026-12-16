---
id: FAQ-03
titulo: Una matrícula sale como «Pendiente de subir»
zona: FAQ
tipo: problema
quiero: [pendiente de subir, "no se sube", "flecha naranja", "cambios sin subir", "por que pone pendiente", "editado en rojo"]
relacionados: [LOC-07, LOC-01, SOL-15]
revisado: 1.43.0
---
:::problema
**Síntoma:** la ficha dice **«Pendiente de subir»** y su tarjeta lleva una flecha naranja hacia arriba.

**Por qué:** la matrícula tiene cambios que **solo están en este equipo**. Es normal después de editarla. Los demás equipos aún no los ven.

**Qué hacer:** súbela ([LOC-07](#LOC-07)).
:::

:::pasos
1. Abre la ficha y mira qué campos están en **rojo** («Editado»): son los cambios pendientes.
2. Si son correctos, pulsa **⋮ › «Subir a la Nube»**.
   Si no los quieres, pulsa **⋮ › «Descargar de la Nube»** y se descartan ([LOC-08](#LOC-08)).
3. Si hay muchas, usa **«Subir todo a la nube (N)»** abajo de la lista.
:::

## Si no se quita al subir

| Lo que ves | Qué hacer |
|---|---|
| «Esta matrícula ha sido modificada en la nube» | Elige qué versión se queda ([SOL-15](#SOL-15)). |
| Un error con un motivo («401», «sin URL»…) | La conexión con Power Automate falla. Revisa la configuración ([INI-03](#INI-03)). |
| Estás en Solo Lectura | No se puede subir. Entra como Administrador ([INI-04](#INI-04)). |
