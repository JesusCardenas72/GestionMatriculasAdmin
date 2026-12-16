---
id: SOL-02
titulo: Moverse por las listas de solicitudes
zona: SOL
tipo: referencia
quiero: [lista de solicitudes, filtrar solicitudes, "ordenar por nombre", "numero de orden", "buscar alumno", repetidor, convalidacion, "flechas arriba abajo", refrescar]
relacionados: [SOL-03, SOL-01, INI-07, INI-09]
revisado: 1.43.0
---
Las tres pestañas de Solicitudes tienen la misma lista a la izquierda. Al pulsar una tarjeta se abre su ficha a la derecha.

:::esquema Columna de la lista
| Buscar alumno… (1) x3 | !⟳ (2) |
| Curso: Todos (3) | Especialidad (3) |
| Nombre · NºOrden · Especialidad · Curso (4) x3 | Rep. (5) |
| #07 · Lucía Prado Ferrer · 3EP · Piano (6) x4 |
| ~08 · Mateo Ruiz Gálvez · REP · 2EE x4 |
1. **Buscador**: escribe parte del nombre o de los apellidos. La aspa lo vacía.
2. **Refrescar**: vuelve a pedir la lista a la nube. Úsalo si otro equipo acaba de cambiar algo.
3. **Curso** y **Especialidad**: dejan solo las solicitudes de ese curso o instrumento.
4. **Ordenar**: pulsa una vez para orden ascendente y otra para descendente.
5. **Rep.**: cambia entre «Rep. Sí» (solo repetidores), «Rep. No» y todos.
6. **Tarjeta**: el número grande es el **nº de orden** y debajo va el curso escolar. Al pasar el ratón se despliega con todos los datos.
:::

## Las etiquetas de las tarjetas

| Etiqueta | Qué quiere decir |
|---|---|
| **REP** / **REPETIDOR** | El alumno repite curso. |
| **CONV** / **CONVALIDACIÓN** | Pide convalidar alguna asignatura. |
| Bloque **morado** con dos tarjetas | Es una ampliación: arriba va la ampliación y debajo su matrícula original. El número de la ampliación sale como «N,1» ([SOL-11](#SOL-11)). |

## Con el teclado

- {{↑}} y {{↓}} pasan a la solicitud anterior o siguiente de la lista, sin usar el ratón.
- {{←}} y {{→}} cambian de pestaña.

Estas teclas no hacen nada mientras escribes en un campo de texto.

:::aviso consejo Buscar en todas las pestañas a la vez
El buscador de la cabecera de la aplicación busca en las tres pestañas de Matrículas a la vez ([INI-07](#INI-07)).
:::
