---
id: PRO-05
titulo: Sustituir titular (cambio de plaza para todo el curso)
zona: PRO
tipo: procedimiento
efectos: [equipo, deshacer]
donde: "Profesorado › Sustituir titular"
quiero: [sustituir titular, "cambio de titular", "cambiar profesor del horario", "otro profesor ocupa la plaza", "sustituir profesorado"]
relacionados: [PRO-06, HOR-05, HOR-18, PRO-12]
revisado: 1.41.0
---
Es el **cambio de titular** de comienzo de curso: una persona deja el puesto y otra lo ocupa **para todo el curso**.

:::comparativa
### Sustituir titular (este artículo)
- Quien entra se queda con las clases del que se va.
- **Sí** reescribe el Excel de horarios.
- Quien sale desaparece de los desplegables (queda archivado).
- Queda en el historial de Horarios por si hay que volver atrás.
+++
### Sustitución temporal ([PRO-06](#PRO-06))
- Es una baja laboral: el titular volverá.
- **No** toca el Excel de horarios ni las unidades.
- Se pone desde la ficha del profesor.
:::

## Cómo se hace

:::pasos
1. En la barra de Profesorado pulsa **«Sustituir titular»**. Se abre la ventana «Sustituir profesorado».
2. En **«Sale»** elige a quien deja la plaza.
   Junto a cada nombre ves cuántas clases tiene en este curso.
3. En **«Entra»** escribe el nombre del nuevo («Apellidos, Nombre») o elígelo de la lista si ya estaba.
   Un profesor nuevo del todo se puede escribir aquí; no hace falta volver a cargar la lista.
4. Si cambian varias plazas a la vez, pulsa **«Añadir otra sustitución»** tantas veces como relevos tengas: se aplican todos de una vez.
5. Comprueba el resumen («se cambiarán N clases») y pulsa **«Aplicar sustituciones»**.
6. Vuelve a generar el Excel de horarios ([HOR-05](#HOR-05)).
   Las clases del antiguo salen ya a nombre del nuevo, sin celdas marcadas como erróneas.
:::

## Qué cambia exactamente

El nombre del profesor está en **dos sitios** y la sustitución toca los dos:

1. **Las clases ya guardadas** de este curso, que es lo que se vuelca al Excel cuando lo generas.
2. **La lista del desplegable «Profesor»**: sale quien se va y entra quien llega.

:::aviso cuidado No vale con darlo de baja
Si solo lo das de baja, las clases guardadas **siguen con el nombre antiguo**. En el Excel esas celdas salen con un profesor que ya no está en el desplegable y, al cargar el Excel de vuelta, te pedirá corregir uno por uno todos esos nombres.
:::

## Conviene saber

- **Solo afecta al curso activo.** Los cursos anteriores conservan quién dio realmente cada clase.
- **Si quien entra ya daba clases**, te avisa: sumará las del que sale a las suyas, así que revisa los solapes en el Excel.
- **No admite cadenas** del tipo «A pasa a B» y «B pasa a C» en la misma tanda: hazlo en dos pasos.

:::aviso nube No toca la nube
El cambio se hace en el horario guardado en este equipo. Si los alumnos tienen que enterarse, envíales el horario nuevo desde Horarios › 3 · Comunicar.
:::

## Volver atrás

Queda en el **Historial de horarios** como «Sustitución de profesorado» (el selector de cargas a la derecha de la barra de fases, en Horarios). Si te equivocas, restaura la entrada anterior y vuelven los nombres antiguos ([HOR-18](#HOR-18)).

:::problema
**Síntoma:** «N nombres del horario no están en el profesorado».

**Por qué:** en el Excel de horarios hay un profesor que no tiene ficha.

**Qué hacer:** créale la ficha con «Nuevo» ([PRO-03](#PRO-03)), o usa «Sustituir titular» si ocupa la plaza de otro.
:::
