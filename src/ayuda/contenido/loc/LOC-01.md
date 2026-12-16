---
id: LOC-01
titulo: Qué es Local y por qué «Local manda» al subir
zona: LOC
tipo: concepto
efectos: [equipo, nube]
quiero: [que es local, "copia de trabajo", "pendiente de subir", "local manda", "matriculas locales", sincronizar, "por que hay dos copias"]
relacionados: [LOC-03, LOC-07, LOC-08, INI-12, SOL-15]
revisado: 1.43.0
---
**Local** es la copia de trabajo de las matrículas **en este equipo**. Está en la cápsula **Matrículas**, junto a las tres pestañas de Solicitudes.

## De dónde salen sus matrículas

Local se llena solo. Cada vez que abres la pestaña, compara con la nube:

- **Descarga** las solicitudes que aún no tiene, de las tres pestañas (Pnte. Tramitación, Pnte. Validación y Tramitado), con sus asignaturas y su PDF.
- **Actualiza** las que han cambiado en la nube, si en este equipo no tienen cambios sin subir.
- **Quita** las que ya no están en la nube, si en este equipo no tienen cambios sin subir.

Mientras lo hace, la lista indica que está sincronizando.

## Trabajar en Local

Todo lo que cambias en una ficha de Local se guarda **primero en este equipo**. La matrícula queda marcada como **«Pendiente de subir»** hasta que la subes ([LOC-07](#LOC-07)).

:::comparativa
### Mientras no subes
- El cambio solo existe en este ordenador.
- Los campos cambiados se ven en **rojo**, con la etiqueta «Editado».
- Los demás equipos siguen viendo lo anterior.
+++
### Al subir
- La nube queda **igual que Local**: Local manda.
- Los campos pasan a **verde**, con «Actualizado».
- Todos los equipos ven el cambio.
:::

:::aviso cuidado «Local manda» de verdad
Al subir, la nube se sobrescribe con lo que hay en Local, también las asignaturas. Si otro equipo cambió la misma matrícula en la nube, la aplicación te avisa antes ([SOL-15](#SOL-15)).
:::

## Lo que solo vive en este equipo

Algunas cosas de Local **nunca** se suben ([INI-12](#INI-12)):

- La espera de una ampliación ([LOC-10](#LOC-10)).
- La marca del 2.º pago de la tasa ([LOC-17](#LOC-17)).
- Quién recibió ya el recordatorio del 2.º plazo ([LOC-16](#LOC-16)).
- Las versiones anteriores del PDF, para deshacer ([LOC-09](#LOC-09)).
- Los alumnos fantasma y sus vínculos ([LOC-18](#LOC-18)).
