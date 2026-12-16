---
id: LOC-02
titulo: La lista de Local, sus filtros y sus etiquetas
zona: LOC
tipo: referencia
quiero: [filtros de local, "filtrar matriculas", "forma de pago", "2 pago", "pago fraccionado", anuladas, ampliadas, fantasma, sustitucion, "dos especialidades", 2espec, etiquetas, editado]
relacionados: [LOC-01, LOC-17, LOC-18, SOL-02]
revisado: 1.43.0
---
La columna izquierda de Local se llama **Matrículas Locales**. Funciona como la de Solicitudes ([SOL-02](#SOL-02)): buscador, Curso, Especialidad y botones para ordenar por Nombre, NºOrden, Especialidad y Curso. Con {{↑}} y {{↓}} pasas de una matrícula a otra.

## Los botones de filtro

Cada botón cambia de valor al pulsarlo varias veces. Al pasar el ratón por encima ves todos sus valores.

| Botón | Valores | Para qué |
|---|---|---|
| **Rep.** | Rep. Sí › Rep. No › todos | Repetidores |
| **Fantasma** (fantasma) | No › Sí › Todo | Mostrar u ocultar los alumnos fantasma de Horarios |
| **Sustitución** (flechas) | Pendientes › Vinculados › Sustituidos › Sin Estado › Discrepancia › todos | El estado de los fantasmas ([LOC-18](#LOC-18)) |
| **2Espec** | sí / no | Alumnos con dos instrumentos (mismo nombre, dos matrículas) |
| **Amplia.** | sí / no | Solo las matrículas ampliadas y sus ampliaciones |
| **Anul.** | Anuladas › No anul. › todas | Anulaciones |
| **F. pago** | Todas › Pago total › Sol. beca › Becado › Fraccionado | Forma de pago. Al pasar el ratón ves cuántas hay de cada una |
| **2.º pago** | Pendientes › Pagados | Solo entre las de pago fraccionado ([LOC-17](#LOC-17)) |

## Las etiquetas de las tarjetas

| Etiqueta | Qué quiere decir |
|---|---|
| Flecha hacia arriba (naranja) | **Pendiente de subir**: hay cambios que solo están en este equipo. |
| **EDITADO** | Se cambió en este equipo y ya se subió. |
| **ANULADA** / **Anul.** | Matrícula anulada ([LOC-06](#LOC-06)). |
| **Amp.** y número «N,1» | Es una ampliación ([LOC-12](#LOC-12)). |
| **AMPL. EN ESPERA → 4EP** / **Espera 4EP** | Ampliación autorizada, esperando la matrícula del formulario web ([LOC-10](#LOC-10)). |
| **FANTASMA** / **SUSTITUIDO** | Alumno fantasma de Horarios ([LOC-18](#LOC-18)). |
| **REPETIDOR** | Repite curso. |

## Abajo de la lista

- **Subir todo a la nube (N)**: solo aparece si hay matrículas pendientes de subir ([LOC-07](#LOC-07)).
- **Forzar subida completa**: sube todas, aunque no tengan cambios.
- **Descargar todo**: vuelve a bajar todas desde la nube ([LOC-08](#LOC-08)).
