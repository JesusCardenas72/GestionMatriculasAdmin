---
id: PRO-04
titulo: Tutor y unidad de cada matrícula
zona: PRO
tipo: concepto
efectos: [equipo]
donde: "Profesorado › ficha › Asignar alumnos"
quiero: [tutor, unidad, "asignar alumnos", "alumnos sin profesor", "alumno sin unidad", "quien es el tutor"]
relacionados: [PRO-03, PRO-12]
revisado: 1.41.0
---
Es la regla del centro y explica casi todo lo demás:

:::resumen
El **tutor** de una matrícula es el profesor que le da **Instrumento**, y esa matrícula hereda la **unidad** de ese profesor (por ejemplo «PI-FAA»).
:::

- Es **por matrícula, no por alumno**: quien estudia dos especialidades tiene dos matrículas, con su tutor y su unidad cada una.
- Quien **no imparte Instrumento** (Lenguaje Musical, Coro, Composición…) no tiene unidad, y eso es correcto: no es un dato que falte.
- Por eso la **unidad de la ficha es importante**: si la cambias, cambias de unidad a todos sus alumnos de Instrumento.

## Alumnos que llegan sin profesor de Instrumento

:::pasos
1. Abre la ficha del profesor que les vaya a dar clase.
2. Pulsa **«Asignar alumnos»**.
3. Marca los alumnos y acepta.
   Heredan su unidad.
:::

El aviso «N matrículas sin profesor de Instrumento» te dice cuántos quedan ([PRO-12](#PRO-12)).
