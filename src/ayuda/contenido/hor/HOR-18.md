---
id: HOR-18
titulo: Historial de horarios (ver uno antiguo, restaurar)
zona: HOR
tipo: procedimiento
efectos: [equipo, deshacer]
donde: "Horarios › selector «Carga actual» a la derecha de la barra de fases"
quiero: [historial de horarios, "restaurar horarios", "volver a un horario anterior", "carga actual", "horario historico", "memoria de horarios"]
relacionados: [HOR-07, HOR-05, PRO-05]
revisado: 1.41.0
---
La app **recuerda sola** todos los horarios. Cada vez que generas o cargas un Excel, guarda lo que ha rellenado el profesorado (por curso escolar) y deja una entrada en el **Historial de horarios**. Así, al generar un Excel nuevo, los horarios ya conocidos se rellenan solos.

## Dónde está

A la derecha de la barra de fases de Horarios hay un botón que dice **«Carga actual: …»** con su nombre y fecha. Al pulsarlo se abre el historial: todas las cargas con **día y hora**, su **nombre** y cuántos horarios se añadieron, cambiaron o se quedaron igual.

## Ver un horario antiguo sin tocar nada

:::pasos
1. Pulsa el botón «Carga actual».
2. Elige una carga anterior.
   Se abre como **Horario histórico** y el botón se vuelve **ámbar**.
3. Consulta lo que necesites.
4. Pulsa **«Volver a la actual»**.
:::

:::aviso cuidado
Mientras ves una carga anterior, los cambios y envíos deben hacerse sobre la **carga actual**.
:::

## Qué más puedes hacer en el historial

| Acción | Qué hace |
|---|---|
| Nombre (lápiz) | Ponle nombre para saber qué asignaturas llevaba cada carga |
| Restaurar este estado | Vuelve al estado de ese momento. Se crea una entrada nueva de «Restauración»: no se pierde nada |
| Exportar / Importar historial | Guarda el historial en un archivo o tráelo de otro equipo (no duplica lo que ya tengas) |
| Eliminar del historial | Borra una entrada concreta si ya no la necesitas |

:::aviso consejo Tus datos están seguros
El único borrado de horarios es el **manual** desde el historial. Mientras no lo hagas tú, todos los estados se pueden recuperar.
:::

Las sustituciones de profesorado también dejan su entrada («Sustitución de profesorado»), así que se pueden deshacer restaurando la anterior ([PRO-05](#PRO-05)).
