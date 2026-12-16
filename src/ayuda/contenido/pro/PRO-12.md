---
id: PRO-12
titulo: Avisos de coherencia y cobertura por especialidad
zona: PRO
tipo: problema
efectos: []
donde: "Profesorado › paneles plegables encima de la tabla"
quiero: [avisos de coherencia, "nombres del horario no estan en el profesorado", "matriculas sin profesor", "sin unidad", "profesores sin clases", cobertura]
relacionados: [PRO-04, PRO-05, PRO-03]
revisado: 1.41.0
---
Son los dos paneles plegables encima de la tabla. Cruzan el profesorado con los horarios y con las matrículas del curso.

## Avisos y qué hacer

:::problema
**Aviso:** «N nombres del horario no están en el profesorado» (en rojo).

**Por qué:** en el Excel de horarios hay un profesor que no tiene ficha.

**Qué hacer:** créale la ficha con «Nuevo» ([PRO-03](#PRO-03)), o usa «Sustituir titular» si ocupa la plaza de otro ([PRO-05](#PRO-05)).
:::

:::problema
**Aviso:** «N matrículas sin profesor de Instrumento».

**Por qué:** esos alumnos todavía no tienen tutor, así que tampoco tienen unidad.

**Qué hacer:** abre la ficha del profesor que les vaya a dar clase y usa «Asignar alumnos» ([PRO-04](#PRO-04)).
:::

:::problema
**Aviso:** «N profesores imparten Instrumento y no tienen unidad».

**Por qué:** falta el código de unidad en su ficha.

**Qué hacer:** abre su ficha, rellena «Unidad» y guarda: sus alumnos la heredan.
:::

:::problema
**Aviso:** «N profesores sin ninguna clase en este curso».

**Por qué:** están en la lista pero no aparecen en ningún horario.

**Qué hacer:** comprueba si falta cargar su horario o si deberían estar de baja. Los sustitutos temporales no salen en este aviso: es normal que no tengan clases.
:::

## Cobertura por especialidad

Te dice cuántos alumnos y cuántos profesores hay en cada especialidad. Un **0 en rojo** en «Profesores» significa que hay alumnado de esa especialidad y nadie para darla.
