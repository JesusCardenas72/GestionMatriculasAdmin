# PLAN — Centro de Ayuda y tutoriales interactivos

> Plan de la feature «Ayuda». Escrito el 15 dic 2026 sobre la **v1.40.0**.
> Fuentes: memoria del proyecto, bóveda de Obsidian (44 notas), `AGENTS.md` y el código.
> **La fuente de verdad es el código**: varias notas de Obsidian describen pantallas que ya cambiaron (p. ej. Horarios antes de las fases de la v1.40.0). Cada artículo se escribe mirando la pantalla actual.

## 1. Objetivo

Que **una persona que nunca ha usado la aplicación** pueda trabajar con ella solo con la ayuda: entender para qué sirve cada pantalla, seguir cualquier procedimiento paso a paso y saber, antes de pulsar, **qué consecuencias tiene** cada botón (si toca la nube, si envía un correo, si se puede deshacer).

Tres maneras de aprender, de menos a más guiada:

| Pieza | Para qué | Dónde |
|---|---|---|
| **Centro de Ayuda** | Leer: artículos con pasos, esquemas interactivos, buscador «¿Qué quieres hacer?» | Ventana propia (se puede tener al lado de la app mientras se trabaja) y archivo `.html` independiente |
| **Ayuda contextual** | «Estoy aquí, ¿qué hago?» | Botón **?** en cada pantalla y tecla **F1** → abre el artículo de esa pantalla |
| **Recorridos guiados** | Aprender haciendo, sobre la app real | La app ilumina cada botón por orden y explica qué hace; la persona pulsa |

## 2. Lo que ya existe (y se integra, no se duplica)

| Hoy | Dónde | Qué pasa con ello |
|---|---|---|
| «Ayuda y atajos de teclado» (`AyudaModal.tsx`) | Engranaje | Pasa a ser el artículo **INI-09**; el menú abre el Centro de Ayuda en él |
| Guía de Profesorado, 10 apartados (`GuiaProfesoradoModal.tsx`) | Botón «Ayuda» de Profesorado | Su texto se reparte en los artículos **PRO-**; el botón abre el Centro en PRO-01 |
| Guía del Alumnado Fantasma (`GuiaAlumnosTemporalesModal.tsx`) | Horarios › Preparar | Pasa a **HOR-03 … HOR-08**; mismo cambio de botón |
| `docs/alumnos-temporales.md` | Repositorio | Se deja una línea que remite a la ayuda (evita dos textos que se contradigan) |

Al final de la migración se borran los tres componentes antiguos: una sola ayuda que mantener.

## 3. Cómo se verá y qué tendrá de interactivo

### 3.1 La ventana del Centro de Ayuda

- **Portada**: «Empieza aquí» (ruta de 15 min para quien llega nuevo), tarjetas por zona de la app (con el icono de su pestaña), «Procedimientos completos», «Problemas frecuentes» y la barra de progreso personal («Has completado 4 de 12 recorridos»).
- **Columna izquierda**: índice por zonas, plegable. **Centro**: el artículo. **Derecha**: «En esta página» y «Relacionados».
- **Buscador** que entiende intenciones («enviar el horario», «anular», «la familia no recibe el correo»), sin tildes ni mayúsculas, tolerante a erratas pequeñas.
- **Filtro de perfil**: Administrador / Solo Lectura (en Solo Lectura los artículos marcan en gris lo que no podrá hacer).
- Misma imagen que la app: fuentes DM Sans y DM Serif Display, colores `--tc-*`, modo claro y oscuro.

### 3.2 Piezas de un artículo

| Pieza | Qué es |
|---|---|
| **Insignias de efecto** (arriba del todo) | ☁️ *Cambia la nube* (lo ven todos los equipos) · 💻 *Solo en este equipo* · ✉️ *Envía correo* · ↩️ *Se puede deshacer* / ⛔ *No se puede deshacer* · 🔒 *No disponible en Solo Lectura* |
| **«Dónde está»** | Ruta de clics: *Local › ficha › menú e-Mail's › Genérico* |
| **Pasos numerados con casilla** | Se marcan al hacerlos; la ventana lo recuerda |
| **Esquema con puntos** | Dibujo simplificado de la parte de la pantalla, con números; al pasar el ratón cada número explica su botón |
| **Diagrama clicable** | Estados de una solicitud, ciclo del horario, ciclo de una ampliación: cada caja lleva a su artículo |
| **Avisos** | 💡 Consejo · ⚠️ Cuidado · 🔒 Solo Lectura · ☁️ Afecta a la nube |
| **Comparativas** | Tablas «¿cuál uso?»: Sustituir titular vs. Sustitución temporal; Reemplazar vs. Fusionar; Subir vs. Forzar subida completa |
| **Botón «Muéstramelo»** | Lleva la app principal a esa pantalla y lanza el recorrido (solo dentro de la app; en el `.html` suelto no aparece) |
| **Autoevaluación** | 2–3 preguntas al final de cada procedimiento completo («¿Qué pasa si descargo desde la nube una matrícula con cambios sin subir?») |

### 3.3 Recorridos guiados

- La app oscurece la pantalla salvo el botón del paso, con un bocadillo: qué es, qué hará al pulsarlo y sus insignias de efecto.
- **Nunca pulsa por la persona.** Avanza con «Siguiente» o cuando la persona hace el clic indicado. Así no hay riesgo con los datos reales.
- Los pasos con efectos irreversibles (borrar, tramitar, enviar, subir) **solo se explican**; el recorrido no pide hacerlos.
- Teclado: ← → para moverse, Esc para salir. Si un botón no está en pantalla (p. ej. en Solo Lectura), el paso se muestra sin iluminar y lo dice.
- **Bienvenida**: la primera vez que alguien entra en un equipo, una tarjeta discreta ofrece «Recorrido de bienvenida (3 min)». Se puede cerrar para siempre.

### 3.4 Archivo `.html` independiente

Botón «Guardar la ayuda como archivo HTML» en el Centro: un único archivo con todo (textos, esquemas, buscador), que se abre en cualquier navegador sin la app. Sirve para leer en casa, imprimir o mandar a quien va a empezar. Siempre coincide con la versión instalada porque se genera desde el mismo contenido.

## 4. Catálogo completo de artículos

Leyenda de tipo: **C** concepto · **P** procedimiento · **R** referencia · **S** solución de problemas.
Las insignias de efecto se indican cuando el artículo describe una acción.

### 0 · Primeros pasos (INI)

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| INI-01 | Qué es la app y cómo encaja: formulario web → nube (Dataverse) → app → correos a familias | C | |
| INI-02 | Instalar la app en un equipo nuevo (instalador sin permisos de administrador, enlace fijo, portable de reserva) | P | 💻 |
| INI-03 | Primer arranque: conectar con Power Automate (direcciones de los flows y API key) | P | 💻 🔒 |
| INI-04 | Entrar como Administrador o en Solo Lectura | P | |
| INI-05 | La pantalla principal: cabecera, cápsulas *Matrículas* y *Gestión del Centro*, pestañas, columnas ajustables | C | |
| INI-06 | El curso escolar en vigor (selector de la cabecera) y por qué importa | P | 💻 |
| INI-07 | Buscar un alumno en todas las pestañas | P | |
| INI-08 | Apariencia: tema claro u oscuro y zoom (70–150 %, Ctrl+rueda) | P | 💻 |
| INI-09 | Atajos de teclado *(migrado de AyudaModal)* | R | |
| INI-10 | Qué se puede hacer en Solo Lectura, zona por zona | R | |
| INI-11 | Actualizaciones automáticas: la pantalla de actualización, «Reiniciar» y el aviso si no se pudo comprobar | C | |
| INI-12 | **Nube o este equipo**: qué datos ven todos y cuáles solo este ordenador (espera de ampliación, 2.º pago, recordatorios enviados, versiones del PDF, horarios, profesorado, informes guardados…) | C | |
| INI-13 | Glosario: nube, Local, flow, tramitar, Pnte. Tramitación/Validación, fantasma, ampliación «N,1», anulación, EE/EP, Delphos, modelo 046, Claustro, CCP… | R | |
| INI-14 | La ficha y su PDF: disposiciones A/B/C, minimizar/maximizar, ventana aparte, Ctrl+←/→ | P | 💻 |

### 1 · Solicitudes (SOL) — pestañas Pnte. Tramitación, Pnte. Validación y Tramitado

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| SOL-01 | El camino de una solicitud (diagrama de estados) | C | |
| SOL-02 | Moverse por las listas: filtros, etiquetas REPETIDOR / CONV, bloque morado de ampliación, flechas ↑ ↓ | R | |
| SOL-03 | Leer la ficha: bloques, PDF, Contraer/Expandir todo | R | |
| SOL-04 | Corregir datos personales o de matrícula | P | ☁️ 🔒 |
| SOL-05 | Corregir asignaturas: añadir, cambiar estado, eliminar (y las reglas de enseñanza y especialidad) | P | ☁️ 🔒 |
| SOL-06 | La comprobación con las notas del curso anterior: cada aviso y su salida, «Corregir todo», «Es correcto así», «Dados por buenos» | P | ☁️ |
| SOL-07 | Pedir documentación (pasa a Pnte. Validación) | P | ☁️ ✉️ 🔒 |
| SOL-08 | Aprobar y tramitar | P | ☁️ ✉️ 🔒 |
| SOL-09 | Documentación recibida — Tramitar | P | ☁️ ✉️ 🔒 |
| SOL-10 | El correo: asunto editable, «Enviar a», varias direcciones separadas por coma, reintentar solo el correo | R | ✉️ |
| SOL-11 | Una ampliación llega del formulario web: enlazarla con su matrícula | P | ☁️ |
| SOL-12 | El PDF de la solicitud: añadir documento, quitar hojas, deshacer, enviarlo al alumno (límite de 30 MB) | P | ☁️ ✉️ ↩️ |
| SOL-13 | Imprimir rápido (barra de impresión, elegir páginas) | P | |
| SOL-14 | Borrar una solicitud | P | ☁️ ⛔ 🔒 |
| SOL-15 | «Esta matrícula ha sido modificada en la nube»: comparar tu versión y la de la nube | P | ☁️ |

### 2 · Local (LOC) — matrículas tramitadas

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| LOC-01 | Qué es Local: copia de trabajo de lo tramitado, «Pendiente de subir» y por qué **Local manda** al subir | C | |
| LOC-02 | Lista y filtros (curso, especialidad, F. pago, 2.º pago, Amp., Anul., Fantasma, sustitución, repetidor, dos especialidades) y etiquetas | R | |
| LOC-03 | Editar la ficha: se guarda al salir del campo y solo lo que cambia | P | 💻 |
| LOC-04 | Asignaturas en Local | P | 💻 |
| LOC-05 | Tutor/a y unidad: de dónde salen | C | |
| LOC-06 | Anular una matrícula | P | 💻 → ☁️ al subir |
| LOC-07 | Subir a la nube: una, todas, «Forzar subida completa» (y el aviso de matrícula sin asignaturas) | P | ☁️ 🔒 |
| LOC-08 | Descargar desde la nube: una o todas, y qué se pierde | P | 💻 ⚠️ |
| LOC-09 | El PDF de la matrícula: ver, añadir documento, quitar hojas, deshacer (3 versiones en este equipo) | P | ☁️ ↩️ |
| LOC-10 | **Ampliación de matrícula** paso a paso: interruptor → escaneados → correo con enlace personal y clave → «en espera» | P | ☁️ ✉️ 🔒 |
| LOC-11 | Reenviar el correo de ampliación, «Ver correo enviado» y desactivar la espera | P | ✉️ 💻 |
| LOC-12 | Cuando la ampliación llega: el enlace «N,1» y el bloque morado | C | |
| LOC-13 | «Deshacer ampliación» (escribir DESHACER) y «Sin ampliación · Quitar marca…» | P | ☁️ ⛔ 🔒 |
| LOC-14 | Menú e-Mail's › Genérico: texto libre, adjuntos y el PDF de la matrícula | P | ✉️ |
| LOC-15 | Menú e-Mail's › Situación de la matrícula, Horario y Certificado horario | P | ✉️ |
| LOC-16 | Recordatorio del 2.º plazo de la tasa (a todos los de pago fraccionado) | P | ✉️ 💻 |
| LOC-17 | Marcar el 2.º pago y los filtros de forma de pago | P | 💻 |
| LOC-18 | Vincular una matrícula real con su alumno fantasma («Sustituye a…») | P | 💻 |
| LOC-19 | Borrar una matrícula de Local | P | 💻 ⛔ 🔒 |
| LOC-20 | Pago de la tasa para becarios rechazados (beca no admitida, Modelo 046) | P | ✉️ |

### 3 · Informes (INF)

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| INF-01 | Qué es un informe y sus tres modos: por alumno, por asignatura, profesorado | C | |
| INF-02 | Montar un informe: añadir campos, mover, ocultar, ajustar anchos | P | |
| INF-03 | Ordenar y agrupar | P | |
| INF-04 | Filtrar: embudo de columna, casillas tipo Excel, condiciones, cápsulas, «Quitar filtro» | P | |
| INF-05 | Anulados: No anulados · Anulados · Ambos | R | |
| INF-06 | Informes guardados: guardar, favoritos, predeterminados, predefinidos de fábrica, ocultar y restaurar | P | 💻 |
| INF-07 | Sacar el informe: CSV, Excel, PDF (título, subtítulo, anchos, repetir títulos, salto por grupo, «Guardar configuración») e imprimir | P | |
| INF-08 | Corregir una matrícula desde el informe (lápiz) | P | 💻 🔒 |
| INF-09 | Columnas de horario y el informe «Clases por profesor» | P | |
| INF-10 | Informes del profesorado y la carga docente | P | |
| INF-11 | Columnas de pago (importe 1.er y 2.º pago, situación, «Pagado 2.º plazo», «Fecha 2.º pago») y el informe «Pago fraccionado» | R | |
| INF-12 | Certificados de becas: botón Becas → revisar a mano → Excel para combinar en Word | P | 💻 |
| INF-13 | «El informe no coincide con el formato de horarios»: qué significa | S | |

### 4 · Horarios (HOR) — por fases

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| HOR-01 | El ciclo del horario en un curso (1 Preparar → 2 Revisar → 3 Comunicar → 4 Seguimiento) | C | |
| HOR-02 | La barra de fases, el menú «Comprobar ▾» y la «Carga actual» | R | |
| HOR-03 | Alumnado fantasma: qué es y para qué sirve | C | |
| HOR-04 | Crear fantasmas a mano o importarlos de Excel/CSV | P | 💻 |
| HOR-05 | Generar el Excel para el profesorado (sustitución y fusión automáticas, convalidadas, columnas del informe) | P | 💻 |
| HOR-06 | **Guía para el profesorado**: cómo rellenar el Excel (desplegables, colores de aviso, hojas de resumen). Imprimible para repartir | R | |
| HOR-07 | Cargar el Excel relleno: corregir valores fuera de lista; lo cargado **sustituye** a lo guardado | P | 💻 ↩️ (historial) |
| HOR-08 | Del fantasma al alumno real: vincular y, **después** de generar, limpiar los sustituidos | P | 💻 |
| HOR-09 | Revisar el horario de un alumno: vista Notas/Clásico, aviso de choque de horario | P | |
| HOR-10 | Certificado de horario (firma editable) | P | |
| HOR-11 | Exportar un horario: imprimir, PDF, HTML | P | |
| HOR-12 | Enviar los horarios por correo: filtros, atajos «Pendientes con email» / «Nuevos sin enviar», ventana de envío, adjuntos y documentos comunes | P | ✉️ |
| HOR-13 | Enviar el horario a un solo alumno | P | ✉️ |
| HOR-14 | Listados por asignatura: versión alumnado o profesorado, filtros, PDF compacto, HTML, copiar correos | P | |
| HOR-15 | Listado para el profesor sustituto | P | |
| HOR-16 | Documento de grupos: configurar, pendientes «(Pte.)», chequear integridad, exportar | P | |
| HOR-17 | Seguimiento: cobertura de envíos e historial de campañas (reenviar fallidos) | P | ✉️ |
| HOR-18 | Historial de horarios: ver uno antiguo, restaurarlo, volver a la carga actual | P | 💻 ↩️ |
| HOR-19 | Las cuatro comprobaciones (coherencia, huérfanas, cobertura, integridad) | R | |
| HOR-20 | Borrar los horarios cargados | P | 💻 ↩️ |

### 5 · Profesorado (PRO)

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| PRO-01 | La pestaña: tabla, filtros, casillas, ficha lateral, avisos | R | |
| PRO-02 | Cargar la lista del centro (pantalla de revisión) y «Deshacer carga» | P | 💻 ↩️ |
| PRO-03 | Nuevo profesor, editar la ficha, dar de baja (archiva) o borrar (definitivo) | P | 💻 |
| PRO-04 | Tutor y unidad; «Asignar alumnos» al interino que llega tarde | P | 💻 |
| PRO-05 | Sustituir titular (inicio de curso) | P | 💻 |
| PRO-06 | Sustitución temporal por baja | P | 💻 |
| PRO-07 | Horario complementario: cargar los PDF de la carpeta, PDF sueltos, rellenar a mano | P | 💻 |
| PRO-08 | Claustro y CCP: la regla automática y los retoques a mano | P | 💻 |
| PRO-09 | Enviar correo al Claustro, a la CCP o a los marcados | P | ✉️ |
| PRO-10 | Listado Horarios.Delphos | P | |
| PRO-11 | Hojas de firmas: Claustro y asistencia diaria | P | |
| PRO-12 | Avisos de coherencia y cobertura por especialidad | R | |
| PRO-13 | Importar y exportar (JSON, CSV) | P | 💻 ↩️ |

### 6 · Configuración y mantenimiento (CFG) — menú del engranaje

| Id | Artículo | Tipo | Efecto |
|---|---|---|---|
| CFG-01 | El menú del engranaje, opción por opción | R | |
| CFG-02 | Conexión a Power Automate y «Probar conexión»: cómo leer cada resultado | P | 💻 🔒 |
| CFG-03 | Cursos escolares: cerrar un curso, exportar e importar | P | ☁️ 🔒 |
| CFG-04 | Cargar las notas del curso anterior (CSV de Delphos) | P | 💻 🔒 |
| CFG-05 | Guardar una copia de seguridad (total o por partes) | P | 💻 |
| CFG-06 | Restaurar una copia: Reemplazar o Fusionar, y la copia automática previa (30 días) | P | 💻 ↩️ |
| CFG-07 | Borrar cursos de Dataverse | P | ☁️ ⛔ 🔒 |

### 7 · Procedimientos de principio a fin (RUT)

Encadenan artículos y cada uno tiene su **recorrido guiado** y su autoevaluación.

| Id | Procedimiento | Encadena |
|---|---|---|
| RUT-01 | Mi primer día con la app | INI-04 → 05 → 06 → 12 → 07 |
| RUT-02 | Atender las solicitudes del día | SOL-02 → 03 → 06 → 05 → 08 / 07 |
| RUT-03 | La familia trae la documentación que faltaba | SOL-12 → 09 |
| RUT-04 | Anular una matrícula | LOC-06 → 07 |
| RUT-05 | Una ampliación de matrícula, de principio a fin | LOC-10 → 11 → SOL-11 → LOC-12 |
| RUT-06 | Preparar y enviar los horarios de septiembre | HOR-04 → 05 → 06 → 07 → 09 → 12 → 17 |
| RUT-07 | Llega alumnado nuevo cuando ya hay horarios | LOC-18 → HOR-05 → 07 → 08 → 12 |
| RUT-08 | Un profesor se da de baja | PRO-06 → PRO-09 → HOR-15 |
| RUT-09 | Cobrar el 2.º plazo de la tasa | LOC-17 → 16 → INF-11 |
| RUT-10 | Certificados de becas | CFG-04 → INF-12 |
| RUT-11 | Cerrar un curso y empezar el siguiente | CFG-05 → CFG-03 → INI-06 → CFG-04 → PRO-02 |
| RUT-12 | Preparar un equipo nuevo para otra persona | INI-02 → 03 → 04 → CFG-06 |

### 8 · Calendario del curso (CAL)

Una página con una línea de tiempo del curso (mes a mes): qué toca hacer y enlace al procedimiento. **Necesita las fechas reales del centro** (ver decisión D6).

### 9 · Problemas frecuentes (FAQ)

| Id | Problema |
|---|---|
| FAQ-01 | «Probar conexión» marca clave rechazada (401) o «sin URL» |
| FAQ-02 | El PDF sale con la marca «ERROR DESCARGA» |
| FAQ-03 | Una matrícula sale como «Pendiente de subir» |
| FAQ-04 | El correo falló para una de las direcciones |
| FAQ-05 | La ampliación llegó como matrícula normal (el formulario no estaba en modo ampliación) |
| FAQ-06 | «Sin enlazar con su matrícula» |
| FAQ-07 | No me deja tramitar: la comprobación de notas lo bloquea |
| FAQ-08 | La app no se actualiza en los equipos del centro |
| FAQ-09 | Al cargar el Excel salen nombres de profesor que no están en la lista |
| FAQ-10 | Un alumno anulado sigue en un listado antiguo |
| FAQ-11 | Hay botones en gris (Solo Lectura) |
| FAQ-12 | He restaurado una copia por error |
| FAQ-13 | El PDF pasa de 30 MB y la nube no lo admite |

**Total: 13 + 15 + 19 + 13 + 20 + 13 + 7 + 12 + 1 + 13 = 126 piezas.**

## 5. Cómo se construye (parte técnica)

### 5.1 Contenido

- Un archivo Markdown por artículo en `src/ayuda/contenido/<zona>/<ID>.md`, con cabecera:

  ```yaml
  id: LOC-10
  titulo: Ampliación de matrícula paso a paso
  zona: local
  tipo: procedimiento
  efectos: [nube, correo, soloAdmin]
  donde: "Local › ficha › interruptor «Ampliación de matrícula»"
  quiero: ["ampliar matrícula", "pasar al curso siguiente", "anexo IV"]
  relacionados: [LOC-11, LOC-12, SOL-11]
  recorrido: ampliacion
  revisado: 1.41.0
  ```

- Bloques especiales escritos con una sintaxis sencilla (`:::pasos`, `:::aviso cuidado`, `:::esquema local-ficha`, `:::comparativa`, `:::pregunta`). Se leen con `marked` (+ extensión propia), que va en `devDependencies` (regla del peso del paquete).
- Ventaja: los artículos se pueden leer y corregir en cualquier editor, y Claude los mantiene al cambiar cada pantalla.
- **Esquemas** en `src/ayuda/esquemas/`: dibujos simplificados en SVG/HTML de cada zona de pantalla, con puntos numerados. **Sin datos personales reales nunca** (nombres inventados).

### 5.2 La ventana

- Ventana nativa **autónoma** (patrón B de «Ventana App a Windows»), hash `dialog-ayuda`, añadida a la tabla `DIALOGOS` de `src/main.tsx` y cargada como **trozo propio** (`import()`), como manda «una ventana, un trozo».
- Una sola ventana a la vez: si ya está abierta, se trae delante y navega al artículo pedido (`ayuda:abrir(articulo?)` en `electron/main.ts` + `window.adminAPI.ayuda`).
- «Muéstramelo»: la ventana de ayuda manda `ayuda:mostrarEnApp({ pestana, recorrido })`; el proceso principal lo reenvía a la ventana principal, que cambia de pestaña y lanza el recorrido.
- Progreso (leído, casillas marcadas, recorridos hechos) en `localStorage` del equipo: no hace falta compartirlo.
- Buscador propio (índice en memoria al abrir; sin librerías pesadas).

### 5.3 Ayuda contextual

- Botón **?** fijo a la derecha de la barra de pestañas → artículo de la pestaña o fase activa (tabla `AYUDA_POR_PANTALLA`).
- Tecla **F1** → lo mismo. ⚠️ El panel secreto usa *F12 ×5 y luego F1* (`AdminSecretPanel.tsx`): la ayuda debe ignorar F1 cuando esa secuencia está armada. Hay que coordinar los dos manejadores.
- En los modales grandes (Ampliación, Enviar horarios, Copia de seguridad, Restaurar, Conexión) un enlace pequeño «¿Cómo funciona?» al artículo.
- Los mensajes de error frecuentes (`avisar(...)` en `src/utils/dialogos.ts`) pueden llevar «Ver solución» → artículo FAQ.

### 5.4 Recorridos guiados

- Motor propio, ligero, en `src/ayuda/recorridos/` (sin librerías: un componente que recorta la sombra alrededor del elemento y coloca el bocadillo). Se carga solo cuando se lanza un recorrido.
- Los pasos apuntan a marcas `data-ayuda="local.subirTodo"` que se añaden a los botones reales. Espera a que la pantalla (cargada bajo demanda) aparezca antes de iluminar.
- Definición por recorrido: `{ id, titulo, pestana, pasos: [{ objetivo, titulo, texto, efectos, esperarClic? }] }`.
- Recorridos de partida: bienvenida, solicitudes, Local, ampliación, horarios (uno por fase), informes, profesorado, engranaje.

### 5.5 Exportar a `.html`

- La ventana tiene «Guardar la ayuda como HTML»: arma un único documento con artículos, esquemas (en línea), estilos y el buscador, y lo guarda con el diálogo de Windows. Sin «Muéstramelo» ni recorridos (no hay app detrás).
- Mismo criterio que ya usa el listado por asignaturas: HTML autónomo con datos y lógica dentro.

### 5.6 Peso y rendimiento

- El trozo de la ayuda no se descarga en la pantalla de entrada ni en la principal: solo al abrir la ventana.
- Añadir al test `src/test/tamanoPaquete.test.ts` el límite de la ventana `dialog-ayuda` (como los demás diálogos, 1200 KB) y vigilar que el paquete siga bajo 30 MB.
- Con esquemas dibujados (no capturas) el peso es mínimo.

### 5.7 Pruebas automáticas

`src/ayuda/__tests__/contenido.test.ts`:

1. Cada artículo tiene cabecera válida e `id` único.
2. Todos los `relacionados` y enlaces internos existen.
3. Cada pestaña y cada fase de Horarios tienen artículo en `AYUDA_POR_PANTALLA`.
4. Cada paso de recorrido apunta a un `data-ayuda` que existe en `src/` (si alguien quita un botón, el test avisa).
5. Ningún artículo contiene direcciones de correo o DNI con forma real.

Además, pruebas del buscador (tildes, erratas) y del motor de recorridos (elemento ausente, Esc, avance con clic).

### 5.8 Mantenimiento (regla nueva para `AGENTS.md`)

> **Ayuda viva:** toda función nueva o cambio visible actualiza su artículo en `src/ayuda/contenido/` (y `revisado:`), y si un recorrido usa ese botón, su marca `data-ayuda`. Va en el mismo commit que el cambio.

Se añade también en Obsidian una nota «Módulos/Centro de Ayuda».

## 6. Fases

Cada fase se publica por separado y deja algo útil desde el primer día.

| Fase | Qué incluye | Versión propuesta |
|---|---|---|
| **1 · Cimientos** | Ventana del Centro de Ayuda, formato de artículos, portada, buscador, exportar a `.html`, insignias. Contenido: **INI completo** (13) + migrar las tres ayudas actuales (atajos, Profesorado, Fantasma) | 1.41.0 (MENOR) |
| **2 · Matrículas** | SOL (15) + LOC (19) + FAQ-02…07, 11, 13 + esquemas de esas pantallas | 1.42.0 |
| **3 · Gestión del Centro** | HOR (20) + INF (13) + PRO (13) + CFG (7) + resto de FAQ | 1.43.0 |
| **4 · Ayuda contextual y procedimientos** | Botón ?, F1, enlaces «¿Cómo funciona?» y «Ver solución», RUT (12), calendario | 1.44.0 |
| **5 · Recorridos guiados** | Motor, marcas `data-ayuda`, bienvenida y 8 recorridos, autoevaluaciones | 1.45.0 |
| **6 · (Opcional) Modo demostración** | La app con datos inventados y sin tocar la nube: capturas reales seguras y «modo práctica» para ensayar tramitar, subir o enviar sin consecuencias | 1.46.0 |

Orden de prioridad del contenido dentro de cada fase: primero lo que una persona nueva hace la primera semana (entrar, solicitudes, Local), lo último lo que se hace una vez al año (cerrar curso, becas).

**Cómo se comprueba cada fase**: tests en verde, `npm run build`, y abrir la app para ver la ventana, el buscador y cada artículo de la fase en modo claro y oscuro. Antes de publicar, Jesús revisa los textos (es quien conoce el procedimiento real del centro).

## 7. Decisiones pendientes (de Jesús)

| # | Pregunta | Recomendación |
|---|---|---|
| D1 | ¿Ayuda en **ventana aparte** o dentro de la ventana principal? | Aparte: se puede tener al lado mientras se trabaja |
| D2 | ¿**Esquemas dibujados** o **capturas reales**? | Esquemas: no muestran datos de alumnos, pesan poco, sirven en modo oscuro y no envejecen con cada retoque. Capturas, solo si se hace la Fase 6 |
| D3 | ¿Se hace la **Fase 6** (modo demostración y práctica)? | Decidir al terminar la Fase 5: es la más costosa (hay que imitar todos los flows de Power Automate) |
| D4 | ¿El **panel secreto** y el cambio de clave de administrador salen en la ayuda? | No en la ayuda general. Una «Guía del responsable» aparte, solo en el repositorio |
| D5 | ¿Qué **perfiles** usan la app (Secretaría, Jefatura de Estudios, Dirección…)? | Con eso se crean rutas por perfil en la portada |
| D6 | **Fechas reales** del curso (plazos de matrícula, horarios, 2.º plazo, becas) | Necesarias para el calendario (CAL) |
| D7 | ¿Se **publica** el `.html` de la ayuda (GitHub Pages o carpeta de Teams)? | Solo si lo pides; publicar llega a todos los equipos |
| D8 | ¿**F1** abre la ayuda? | Sí, coordinado con el panel secreto |

## 8. Riesgos y cómo se evitan

| Riesgo | Medida |
|---|---|
| La ayuda se queda vieja | Regla «Ayuda viva» en `AGENTS.md`, campo `revisado:`, test de marcas `data-ayuda` |
| Mostrar datos reales de alumnos | Solo esquemas con nombres inventados; test que busca correos y DNI con forma real |
| Un recorrido hace algo irreversible | Los recorridos nunca pulsan; los pasos peligrosos solo se explican |
| La app pesa más | Trozo propio solo al abrir la ayuda, sin librerías pesadas, límite en el test de tamaño |
| Textos que no cuadran con cómo trabaja el centro | Revisión de Jesús en cada fase antes de publicar |
| Obsidian desactualizado como fuente | Cada artículo se escribe mirando el código y la pantalla de la versión actual |
