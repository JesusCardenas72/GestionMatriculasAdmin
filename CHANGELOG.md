# Historial de versiones

Este archivo registra los cambios de cada versión de **Gestión Matrículas Admin**.

El número de versión tiene tres partes: **MAYOR.MENOR.PARCHE**
- **MAYOR**: cambios grandes que modifican la forma de usar la app.
- **MENOR**: funciones nuevas que no rompen lo existente.
- **PARCHE**: correcciones de fallos y ajustes pequeños.

---

## [1.45.0] - 2026-12-17

### Cambiado
- **Horarios › 3 · Comunicar › Listados por asignatura**: el interruptor «Para el alumnado / Para el profesorado» aparece deslizándose junto a la pestaña, con aspecto de bajorrelieve; ya no está en la barra de abajo.
- **Horarios › 3 · Comunicar › Correos**: la búsqueda y los filtros se ordenan en dos columnas. A la izquierda, el buscador con Curso y Especialidad; a la derecha, la cápsula de órdenes y filtros, el filtro de envío del horario y los botones «Marcar estos» y «e-Mail's de las marcadas». El separador del medio se arrastra para dar más ancho a un lado, y este equipo recuerda el ancho elegido.

---

## [1.44.0] - 2026-12-17

### Añadido
- **Correo Genérico personalizable** (e-Mail's › Genérico, y el Genérico a varios alumnos de Horarios › Comunicar › Correos): **10 colores** a elegir, y el resto de tonos del correo (fondo, ficha del alumno, pie, enlaces) se ajustan solos; **icono de la cabecera** a elegir de un catálogo por temas (Secretaría, matrícula, clases y horarios, envío y requerimiento de documentación, pago de tasas, información docente, 2.ª especialidad, ampliación, avisos y actividades). Los iconos son emojis para que se vean en cualquier programa de correo.
- **Plantillas de correo**: guardan asunto, título, mensaje, ficha, color e icono con el nombre del «Título del correo», para reutilizarlas. Se guardan solo en este equipo.

---

## [1.43.0] - 2026-12-16

### Añadido
- **Centro de Ayuda, Fase 2**: 42 artículos nuevos. **Solicitudes** (15): el camino de una solicitud, listas y ficha, corregir asignaturas, la comprobación con las notas del curso anterior, pedir documentación, tramitar, la ventana del correo, enlazar ampliaciones, el PDF (añadir, quitar hojas, deshacer, enviar), imprimir, borrar y el conflicto con la nube. **Local** (19): qué es Local y por qué «Local manda», filtros y etiquetas, editar la ficha, asignaturas, tutor/a y unidad, anular, subir y descargar, el PDF, la ampliación de matrícula de principio a fin, deshacer ampliación, los correos del menú «e-Mail's», el recordatorio y la marca del 2.º pago, el vínculo con el alumno fantasma y borrar. **Problemas frecuentes** (8): «ERROR DESCARGA», «Pendiente de subir», un correo que falló, una ampliación que llegó como matrícula normal, «Sin enlazar», no me deja tramitar, botones en gris y un PDF de más de 30 MB.
- **Esquemas de pantalla** en los artículos: un dibujo sencillo de la pantalla con puntos numerados; al pasar el ratón por un punto se resalta su explicación. También en la ayuda guardada como HTML.

### Corregido
- **Ayuda «Del fantasma al alumno real»**: el selector «Sustituye al alumno fantasma» ofrece los fantasmas del mismo instrumento de cualquier curso (primero los del mismo curso), no solo los del mismo curso.

---

## [1.42.0] - 2026-12-16

### Añadido
- **Horarios › 3 · Comunicar › Correos con todas las matrículas de Local**: cada una con su horario si lo tiene (los horarios que no casan con ninguna matrícula siguen en la lista con la etiqueta «SIN LOCAL»). Nuevo filtro **«Sin horario»**.
- **Los mismos filtros y órdenes que la pestaña Local** en Correos: buscador, Curso, Especialidad, Nombre, NºOrden, Especialidad, Curso, Rep., Fantasma, Sustitución, 2Espec, Amplia., Anul., F. pago y 2.º pago.
- **Botón «e-Mail's» en cada matrícula** de Correos, con los mismos correos que la ficha Local: Genérico, Situación de la matrícula, Horario, Certificado horario y Recordatorio 2.º plazo de la tasa. Si la matrícula tiene cambios sin subir, el correo de situación pide subirlos antes desde Local.
- **Botón «e-Mail's · N marcadas»** en Correos para las matrículas marcadas (ahora se puede marcar cualquier matrícula, no solo las que tienen horario): **Genérico** a varios (un mismo texto y adjuntos; cada alumno recibe su correo con su nombre, uno a uno, con progreso), **Situación de la matrícula** y **Certificado horario** una ventana detrás de otra («2 de 5», «Parar aquí»), **Horario** a las marcadas que lo tienen y **Recordatorio 2.º plazo** solo a ellas.

### Cambiado
- **Seguimiento deja de ser la fase 4** de Horarios: ahora es un botón a la derecha de la barra, junto a «Comprobar». Las fases quedan en 1 · Preparar, 2 · Revisar y 3 · Comunicar.
- **Cabecera de la ficha Local**: «Ampliación de matrícula», «Forma de Pago» y «2.º pago» pasan arriba a la derecha, junto al botón Borrar, como rectángulos con esquinas redondeadas (antes cápsulas). Abajo quedan «e-Mail's» y ⋮.
- **Botón Borrar** con fondo terracota.

---

## [1.41.0] - 2026-12-16

### Añadido
- **Centro de Ayuda** (engranaje › «Centro de Ayuda»): ventana propia que se puede tener al lado de la aplicación, con portada, recorrido «Empieza aquí», índice por zonas y buscador «¿Qué quieres hacer?» (sin tildes ni mayúsculas, tolera una errata).
- Cada artículo indica con **insignias** qué pasa al usarlo: cambia la nube, solo en este equipo, envía correo, se puede o no se puede deshacer, no disponible en Solo Lectura. Interruptor **Administrador / Solo Lectura** para ver lo que no se puede hacer sin clave.
- **Pasos con casilla** para ir marcando lo hecho y progreso de lectura (se recuerdan en este equipo).
- **«Guardar como HTML»**: toda la ayuda en un único archivo que se abre en cualquier navegador, con tema claro y oscuro.
- 32 artículos: **Primeros pasos** (INI-01…13: entrar, pantalla principal, curso escolar, buscar, apariencia, atajos, Solo Lectura, actualizaciones, nube o este equipo, glosario…), **Profesorado** (PRO-01…13) y **Horarios** (alumnado fantasma, generar y cargar el Excel, vincular, historial).

### Cambiado
- La guía de Profesorado, la guía del Alumnado Fantasma y «Ayuda y atajos de teclado» pasan al Centro de Ayuda: los botones «Ayuda» de Profesorado y «¿Cómo funciona?» de Horarios › Preparar abren su artículo.

---

## [1.40.0] - 2026-12-11

### Cambiado
- **Pestaña Horarios organizada por fases**, en el orden del trabajo: **1 · Preparar** (alumnado fantasma, generar el Excel y cargarlo relleno), **2 · Revisar** (horario de cada alumno), **3 · Comunicar** (Correos, Listados por asignatura y Documento de grupos) y **4 · Seguimiento** (cobertura y historial de envíos). Cada fase avisa de lo pendiente.
- **Carga actual siempre a la vista**: el botón «Historial de horarios» pasa a ser el selector «Carga actual ▾»; en ámbar, con «Volver a la actual», cuando se ve un horario histórico.
- **Revisar** queda solo para ver: filtros a la vista con su número (Todos, Nuevos, 2 especialidades, Sin email), un único «Exportar ▾» y «Enviar por email» para el alumno mostrado.
- **Correos**: lista de destinatarios con filtros (Pendientes, Enviados, Sin email, Nuevos) y panel de envío con atajos «Pendientes con email» y «Nuevos sin enviar». «Enviar a todos» deja de estar siempre a la vista. «Pendientes» son ahora los que tienen email y aún no lo han recibido.
- **Preparar** en una sola columna (1 → 2 → 3) con guía fija de pasos; el alumnado fantasma se pliega cuando no hay pendientes.
- **Listados y Documento de grupos**: «Exportar ▾» con todas las salidas (sustituye a la ventana «¿Cómo quieres exportar?»).

### Añadido
- Menú **«Comprobar ▾»** con las cuatro comprobaciones: coherencia Local ↔ Horario, clases que se quedarían fuera del Excel, cobertura de envíos e integridad del documento de grupos.
- **Seguimiento**: resumen de cobertura con atajos a Correos ya filtrado.

---

## [1.39.3] - 2026-12-09

### Corregido
- **Recordatorio del 2.º plazo**: el importe se calcula ahora como en el formulario web (matriculacion-digital): la mitad de la parte académica de la tasa (curso, pendientes +20 %, convalidadas, repetidor y reducción), sin los gastos administrativos. Antes se tomaba el 40 % de la tasa total. Lo mismo para quién cuenta como «2.º pago» en Local e Informes. Límite: la matrícula de honor no se guarda en Local y no se descuenta.

### Añadido
- **Correo del recordatorio**: botón «Ir al Modelo 046» y cuadro «Cómo rellenarlo» con los datos de cada campo y el total a ingresar de ese alumno.

---

## [1.39.2] - 2026-12-09

### Añadido
- **Recordatorio del 2.º plazo**: selector «Destinatarios» en la ventana: solo con el 2.º pago pendiente (por defecto, para nuevos recordatorios) o todos los de pago fraccionado (los que ya pagaron aparecen señalados).
- **Correo del recordatorio**: al final, en letra pequeña, «Información complementaria» con la normativa del pago fraccionado (Orden 68/2022, arts. 5.5.b, 6.3 y 6.4).

---

## [1.39.1] - 2026-12-04

### Añadido
- **Local — 2.º pago**: en las matrículas con pago fraccionado, junto a «Forma de Pago», una etiqueta «2.º pago pendiente» que con un clic queda como pagado (con fecha, que se puede cambiar o quitar). Se guarda solo en este equipo, no se pierde al descargar de la nube y entra en la copia de seguridad.
- **Local — filtros**: «2.º pago» (Pendientes › Pagados) y «F. pago» cíclico (Todas › Pago total › Solicita beca › Becado › Fraccionado), con el número de fichas.
- **Informes**: campos «Pagado 2.º plazo» (Sí/No) y «Fecha 2.º pago» en el grupo Matrícula, para filtrar y listar.

### Cambiado
- **Recordatorio del 2.º plazo**: ya no se envía a quien tiene marcado el 2.º pago.

## [1.39.0] - 2026-12-04

### Añadido
- **Local**: nuevo botón «e-Mail's» junto a los tres puntos, con todos los correos al alumno: Genérico, Situación de la matrícula, Horario y Certificado horario. Esas opciones salen del menú de los tres puntos.
- **Correo genérico**: mensaje libre para cualquier aviso del curso, con archivos adjuntos y una casilla para adjuntar el PDF de la matrícula con sus documentos (si no está en el equipo, se trae de la nube).
- **Recordatorio del 2.º plazo de la tasa**: envío a todos los alumnos con pago fraccionado, cada uno con su importe (40 % de la tasa), el plazo de pago y cómo entregar el justificante (respondiendo al correo con el PDF o en Secretaría). Recuerda en este equipo a quién se le ha enviado.

### Cambiado
- **Local**: «Forma de Pago» se muestra en la carátula junto al botón «e-Mail's», alineada a la derecha.

## [1.38.5] - 2026-12-01

### Añadido
- **Local**: nuevo filtro «Amplia.» junto a «2Espec» y «Anul.». Muestra solo las matrículas ampliadas: la matrícula de origen y su ampliación.

## [1.38.4] - 2026-12-01

### Cambiado

- **Botón «Sin enlazar · Enlazar con su matrícula» más visible** en la cabecera de las ampliaciones que aún no están enlazadas con la matrícula que amplían (fichas de Solicitudes y de Local). Antes era un texto pequeño subrayado; ahora es un botón rojo con borde e icono de enlace (`src/components/BotonEnlazarAmpliacion.tsx`). Hace lo mismo: abre la búsqueda para enlazarla.

## [1.38.3] - 2026-11-30

### Corregido

- **Editar un campo sin cambiarlo ya no cuenta como edición** en la ficha de Local (`src/utils/cambiosFicha.ts`). Antes, al salir de cualquier campo se volvía a guardar la ficha entera: se cambiaba el formato de los textos (p. ej. «GARCÍA» → «García»), aparecía «Editado» y pedía «Subir a la nube». Ahora solo se guarda el campo que cambia de verdad (sin contar espacios al principio o al final), con su formato; si no cambia nada, no se guarda nada.

### Añadido

- **«Sin ampliación · Quitar marca…»** en la cabecera de una matrícula marcada «Matrícula ampliada» cuya ampliación ya no existe (p. ej. se borró la `,1` con «Borrar»): quita la marca, también en la nube, para poder activar de nuevo «Ampliación de matrícula». No borra nada. Para saber si tiene ampliación se mira también el curso escolar y el nº de orden (`tieneAmpliacion`).

## [1.38.2] - 2026-11-30

### Añadido

- **«Deshacer ampliación»** en el menú ⋮ de las fichas de ampliación (`,1`) de Local: borra la ampliación (también en la nube, con su PDF) y quita la marca «Matrícula ampliada» de la original, que se sube a la nube y vuelve a poder ampliarse con el interruptor. Sirve para rehacer con enlace y clave las ampliaciones creadas con el asistente antiguo.
- **Confirmación escrita**: para deshacer hay que escribir **DESHACER**; hasta entonces el botón «Sí, deshacer ampliación» no se puede pulsar.

## [1.38.1] - 2026-11-30

### Cambiado

- **Una sola forma de hacer una ampliación de matrícula.** En Local, la opción del menú ⋮ (antes «Crear Ampliación», ahora «Ampliación de matrícula…») y la casilla «Ampliación» del bloque de datos abren el mismo proceso que el interruptor: escaneados al PDF y correo con el **enlace personal al formulario web y su clave de acceso**, con vista previa. Después quedan «Reenviar correo» y «Ver correo enviado».
- **Texto del aviso de formalización** en el correo de ampliación: la matrícula queda formalizada al hacerla en el formulario web y adjuntar allí el justificante de pago con el botón «Adjuntar documentación»; el proceso es el mismo que en la matrícula de comienzo de curso.

### Eliminado

- El asistente antiguo de ampliación, que creaba la copia `,1` en Local y mandaba un correo con las tasas sin enlace ni clave. Las copias `,1` que ya existen se siguen viendo, generando su PDF y subiendo.

## [1.38.0] - 2026-11-26

### Añadido

- **Campo «Enviar a» en todas las ventanas de correo** (`src/components/CampoDestinatarios.tsx`): Tramitar / Pedir documentación (Solicitudes y Local), «Crear Ampliación», «Enviar al alumno» y Ampliación de matrícula. Casilla con el correo de la matrícula (marcada de entrada) y campo para **añadir otras direcciones**, separadas por coma; no deja enviar sin destinatarios o con una dirección mal escrita. Antes la cabecera solo decía a qué dirección iba.
- **«Ver correo enviado»** en la ficha de Local (`src/components/modals/CorreosEnviadosAmpliacionModal.tsx`): muestra el correo de ampliación **exactamente como se envió** (destinatarios, asunto, **clave de acceso** y cuerpo). Con reenvíos se elige cuál ver. Solo para los correos enviados desde esta versión.

## [1.37.0] - 2026-11-26

### Añadido

- **Interruptor «Ampliación de matrícula» en Local** (`src/components/modals/ActivarAmpliacionModal.tsx`). En la ficha de un alumno ya matriculado abre una ventana de dos pasos:
  1. Añadir al PDF del expediente los escaneados de la **solicitud de matriculación en más de un curso (Anexo IV)** y del **Informe de ampliación** del Equipo Docente (como «Añadir documento»: se sube a la nube).
  2. Enviar el correo **«Ampliación de matrícula autorizada»** al correo de la matrícula y/o a **otro correo**: aceptada y autorizada por Jefatura de Estudios y el Equipo Docente, matricularse con la mayor brevedad, pasos del formulario, si mantiene beca (solo Profesional), exención o el 50 % de familia numerosa general y, si paga, los datos del Modelo 046. El importe lo calcula el formulario web.
  
  La matrícula queda **«Ampliación a EE4 · esperando matrícula»** (ficha) y **«AMPL. EN ESPERA → EE4»** (lista). La marca es solo de este equipo y desaparece sola al enlazar la ampliación. No se ofrece en EE4/EP6, anuladas, temporales ni matrículas ya ampliadas.
- **Enlace personal al formulario web** (`src/utils/enlaceFormularioAmpliacion.ts`). El botón del correo abre la matrícula digital **en modo ampliación solo para esa familia** y **con los datos de su matrícula ya rellenos** (los tutores no, porque Dataverse no los guarda). Los datos van **cifrados** dentro del enlace y se abren con una **clave de acceso de 8 caracteres, distinta en cada correo**, que va escrita en él. Vale 60 días.
- **«Reenviar correo»** junto al interruptor: lo envía otra vez con **otra clave** y un aviso de que ya se envió otro y hay que matricularse una sola vez. Se guarda el historial de envíos con sus claves (al pasar el ratón por el interruptor).

### Cambiado

- Al enlazar una ampliación con su matrícula original (al tramitar), la ventana **marca sola la matrícula que la esperaba** («Esperaba ampliación a EE4») y avisa si ninguna la esperaba.

## [1.36.0] - 2026-11-10

### Añadido

- **Varios correos por alumno.** El campo «Correo electrónico» admite dos o más direcciones separadas por coma (`ana@x.com, padre@y.com`; también vale el punto y coma). Cada dirección recibe su propio correo, con el mismo asunto, texto y adjuntos (`src/api/email.ts`, `src/utils/emails.ts`). Si una falla, el aviso dice cuál falló y a cuáles sí se envió.
- **Icono con el número de correos** (`src/components/ContadorEmails.tsx`) junto a «Correo electrónico» en la ficha de la solicitud, la de la matrícula y la ventana de edición cuando hay dos o más direcciones; al pasar el ratón muestra la lista. También aparece en el listado de horarios para profesores.

### Cambiado

- «Copiar email» del listado de horarios copia todas las direcciones de cada alumno, sin repetir, separadas por «; ».

## [1.35.0] - 2026-11-04

### Añadido

- **Pestañas agrupadas en dos cápsulas plegables** (`src/components/TabBar.tsx`). «Matrículas» (Pnte. Tramitación, Pnte. Validación, Tramitado) y «Gestión del Centro» (Local, Informes, Horarios, Profesorado). Cada una se pliega en un botón con su icono; al desplegarla, las pestañas se abren hacia la derecha con una animación y recolocan las que quedan a su derecha. El estado de cada cápsula se recuerda entre arranques.

### Cambiado

- La barra de pestañas se alinea a la izquierda de su zona (antes estaba centrada), para que al desplegar las cápsulas crezca hacia la derecha.

## [1.34.1] - 2026-10-26

### Cambiado

- **Republicación de la 1.34.0 con número nuevo.** Sin cambios de funcionamiento respecto a la 1.34.0: se sube el número de versión para que todos los equipos vuelvan a descargar e instalar la aplicación.

## [1.34.0] - 2026-10-26

### Añadido

- **Informes · botón «Notas curso AA/AA»** (`src/utils/informeNotasAnteriores.ts`). Nuevo modo junto a «Por alumno», «Por asignatura» y «Profesorado». Muestra el archivo de notas de Delphos del curso anterior que se carga desde el engranaje → «Notas del curso AA/AA», con una fila por alumno y asignatura. El año sale del curso elegido en la cabecera.
- **Columnas del grupo «Notas del curso anterior»**: apellidos, nombre, nombre completo, matrícula Delphos, enseñanza/curso, especialidad, asignatura, código de materia, situación (Matriculada, Pendiente, Ya superada…), nota Ordinaria, nota Extraordinaria, nota final y si está superada. También el resumen del alumno, repetido en cada una de sus filas: n.º de asignaturas, n.º de suspensas y nota media. Las notas siguen las reglas de la comprobación de solicitudes: manda la Extraordinaria si tiene nota y un «No presentado» cuenta 2,5 en la media.
- Funcionan los filtros, el orden, el agrupado, la exportación a Excel o CSV, el PDF y los informes guardados. En este modo no salen «Editar» ni el filtro de anulados, y si no hay archivo cargado la tabla explica dónde cargarlo.

## [1.33.0] - 2026-10-22

### Añadido

- **Ampliaciones de matrícula que llegan desde el formulario web** (`src/utils/enlaceAmpliacion.ts`, `src/utils/enlazarAmpliacionNube.ts`, `src/components/modals/EnlazarAmpliacionModal.tsx`). El formulario las envía con `cr955_ampliacion = true` y un nº de orden nuevo. Al tramitarlas («Aprobar y tramitar» o «Documentación recibida — Tramitar»), una ventana propone la matrícula original del alumno: mismo curso escolar, DNI y especialidad, ni anulada ni ampliación. Con una sola candidata basta con confirmar; con varias hay que elegir; sin ninguna se puede seguir sin enlazar. «Enlazar y tramitar» le da a la ampliación el nº de la original y marca la original como ampliada en Dataverse (Flow I), igual que hace el asistente de ampliación.
- **Enlazar en cualquier momento**: aviso «Sin enlazar con su matrícula · Enlazar…» en la ficha de la solicitud y en la ficha local. En Local solo cambia el equipo y se sube con «Subir a la nube».
- **Número «N,1»** en la ficha y en la lista de solicitudes, con la etiqueta «Ampliación de matrícula» y «de la matrícula Nº N».
- **Ampliación y original en un solo bloque** en las listas de Pte. Tramitación, Pte. Validación, Tramitado y Local (`src/components/BloqueAmpliacion.tsx`). Arriba va la ampliación, que es la matrícula en vigor, y debajo, sangrada, la original («Matrícula original · sustituida por la ampliación»). Cada una se abre por separado y las flechas ↑/↓ siguen ese orden. En Local sustituye a las tarjetas apiladas.
- **El vínculo se rehace solo en cualquier equipo**: se deduce de que las dos matrículas comparten curso escolar y nº de orden, sin columna nueva. Al descargarlas, Local les pone `origenRowId` y «N,1». Esto arregla también las ampliaciones del asistente, que perdían el vínculo al bajarse en otro equipo.

### Corregido

- **Informes**: una ampliación con datos en Local tapaba la fila de su matrícula original, porque se cruzaban por `origenRowId`. Ahora se cruzan por el rowId propio de cada una.

### Requisitos en Power Automate

- **AdminListarSolicitudes** debe incluir `cr955_anulacion,cr955_ampliacion,cr955_ampliada` en las columnas del *List rows*. Sin ellas, la app no sabe qué solicitudes son ampliaciones. Añadidas el 2026-10-22.
- **AdminSubirMatriculaEditada** (Flow I) ya escribía `cr955_norden`, `cr955_ampliacion` y `cr955_ampliada`. Comprobado, sin cambios.

## [1.32.0] - 2026-10-22

### Añadido

- **Certificado de horario del alumno** (`src/utils/certificadoHorario.ts`, `src/components/modals/CertificadoHorarioModal.tsx`). Es el modelo de Secretaría con el nombre, el DNI, la especialidad y el curso del alumno, la tabla de sus clases (Día, Hora comienzo, Hora fin, Asignatura, ordenada por día y hora) y la fecha del día. Una ventana con vista previa deja retocar el nombre, el DNI y «alumno/alumna», y desde ahí se imprime o se guarda en PDF.
- Botón **«Certificado»** en Horarios › Horarios Individuales y opción **«Certificado de horario»** en Local › menú de 3 puntos. Desde Local, el horario se busca primero por nº de orden y luego por nombre, y si el alumno tiene dos instrumentos se toma el de esa matrícula. Si no tiene horario cargado, la ventana lo avisa.
- **Firma editable**: «Secretario/Secretaria» y el nombre (por defecto D. Santiago Aguilar Rodero). «Guardar como secretario por defecto» lo deja fijo para las próximas veces (`electron/certificado-store.ts`, `certificado-horario.json`). Entra en la copia de seguridad, en «Preferencias».

## [1.31.0] - 2026-10-21

### Añadido

- **Quitar hojas del PDF de una matrícula** (`src/components/EditarPdfModal.tsx`, `quitarHojasPdf` en `src/utils/pdfAnadirDocumento.ts`). Se marcan las hojas sobre miniaturas y «Ver cómo queda» enseña el resultado antes de guardar. Desde ahí se puede «Volver a elegir» sin perder lo marcado o cancelar sin cambiar nada. No deja quitar todas las hojas.
- **Vista previa antes de guardar** también en «Añadir documento» (sustituye a la confirmación; se abre en la primera hoja añadida) y en «Deshacer».
- **Historial de versiones del PDF**: cada cambio guarda antes la versión que había (como mucho 3 por matrícula, solo en el equipo donde se hizo) en `cursos/pdfs/<curso>/versiones/<id>/`. «Deshacer último cambio» (antes «Quitar lo añadido») retrocede paso a paso. El original que guardaba la v1.29.0 se aprovecha como la versión más antigua.
- **Pestaña Local**: Enviar al alumno, Quitar hojas, Añadir documento y Deshacer, en el bloque «Gestión Local». Si la matrícula ya está en la nube, el cambio se sube al momento (comparte PDF e historial con las pestañas de estado). Si solo está en el equipo, se guarda allí y viaja con «Subir a la nube».

### Cambiado

- **Los visores de PDF se abren con «Se ajusta al ancho»** (`view=FitH` en `src/components/PdfViewer.tsx`).
- Los botones del PDF pasan a `src/components/HerramientasPdf.tsx` (antes `AnadirDocumentoPdf.tsx`), compartido por la ficha de solicitud y la ficha local.

## [1.30.0] - 2026-10-16

### Añadido

- **Profesorado → «Borrar profesor»** en la ficha (`profesoradoBorrar` en `electron/profesorado-store.ts`). A diferencia de «Dar de baja», que archiva la ficha, la borra del todo junto con su horario complementario y sus retoques en los grupos de correo y en las hojas de firmas. Pide confirmación, avisa si tiene clases en el curso (se quedan a su nombre sin ficha; para relevarle está «Sustituir profesorado») y no deja borrar a quien está en una sustitución temporal abierta, como titular o como sustituto.
- **Segundo tirador a la derecha de la ficha** en Solicitudes y Matrículas Locales (`rightHandle` en `src/components/ResizableColumns.tsx`): permite estrechar la ficha desde su borde derecho. Por defecto ocupa todo el ancho; el botón de restablecer columnas lo devuelve a ese estado.

### Cambiado

- Las fichas de Solicitudes (Pnte. Tramitación/Validación) y de Matrículas Locales ocupan todo el ancho disponible (antes tenían un ancho máximo fijo).
- Matrículas Locales: en la cabecera de la ficha, las etiquetas (Curso, Esp., Forma de Pago) van en gris más suave y la línea se parte si no cabe, dejando libre el hueco del botón de tres puntos.
- Tests: `src/test/profesoradoStore.test.ts`. 57 archivos / 718 tests en verde.

## [1.29.0] - 2026-10-14

### Añadido

- **Añadir documentos al PDF de una solicitud** (`src/components/AnadirDocumentoPdf.tsx`, `src/utils/pdfAnadirDocumento.ts`). Botón «Añadir documento» junto al PDF de la solicitud. Admite PDF, JPG y PNG y lo añade al final de la solicitud. Antes de subirlo pide confirmación con el número de páginas.
  - El PDF unido se sube a la nube con el flow nuevo **AdminSubirPdfSolicitud** (campo nuevo en la ventana de Conexión; «Probar conexión» lo comprueba con una fila inexistente). Si la subida falla no cambia nada.
  - **PDF protegidos contra cambios** (p. ej. justificantes del modelo 046): sus páginas se dibujan con pdf.js y se añaden como imagen, con el mismo tamaño (`src/utils/pdfRasterizar.ts`). Se ven igual, pero su texto no se puede seleccionar.
  - **«Quitar lo añadido»**: recupera el PDF original, también en la nube. El original se guarda solo en el equipo donde se añadió (`cursos/pdfs/<curso>/originales/`, fuera de las copias de seguridad).
  - Si la solicitud cambió en la nube después de guardar la copia local de su PDF, al abrirla se vuelve a descargar. Así los demás equipos ven el PDF con lo añadido.
- **«Enviar al alumno»**: correo que confirma que su documentación se ha adjuntado correctamente a la solicitud, con la solicitud completa en PDF adjunta (`src/components/EnviarSolicitudEmailModal.tsx`). Asunto y lista de documentos editables, con vista previa. Usa el flow AdminEnviarEmail y no cambia el estado de la solicitud.

### Cambiado

- El cargador de pdf.js pasa a `src/utils/pdfjsCargar.ts`, compartido con la lectura del horario complementario.
- La prueba de peso del paquete toma la pantalla de entrada de `dist/index.html`: pdf-lib genera otro archivo `index-*.js` que la confundía.

## [1.28.1] - 2026-10-13

### Cambiado

- **Matrículas Locales → cabecera de la ficha en dos líneas y con letra más grande** (`src/components/LocalDetail.tsx`): arriba Curso, Especialidad y, a la derecha, Forma de Pago; debajo, Tutor/a y Unidad.
- **Profesorado → Sustituir profesorado: el campo «Entra» tiene desplegable propio** (`src/components/modals/SustituirProfesoradoModal.tsx`), con el mismo aspecto que «Sale» («Nombre (n clases)»). Filtra según se escribe, se maneja con flechas y Enter, se abre hacia arriba si no cabe abajo y sigue admitiendo un nombre que no esté en la lista.

## [1.28.0] - 2026-10-13

### Añadido

- **Instalador y actualización automática** (fase B de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`, vía 1).
  - `npm run dist` genera, además del portable, `GestionMatriculas-vX-Instalador.exe`: un clic, por usuario, sin permisos de administrador, y no borra los datos al desinstalar. Instalada o portable, la app usa la misma carpeta de datos.
  - **Al abrirse, la app instalada comprueba si hay versión nueva** (`electron/actualizador.ts`). Si la hay, en lugar de la pantalla de entrada muestra «Descargando la versión X… N %», la instala y se reinicia sola. Si no puede comprobarlo (sin red, o más de 15 segundos sin respuesta), deja entrar y lo avisa. Si la descarga pasa de un minuto, ofrece «Entrar sin esperar» y la versión se instala al cerrar.
  - Con la app abierta, vuelve a comprobar cada 4 horas y avisa con «Reiniciar ahora» cuando hay una versión descargada.
  - **`npm run publicar`** (`scripts/publicar.mjs`): compila, genera el instalador, pide confirmación y lo sube a la rama `gh-pages`, que GitHub Pages sirve en `https://jesuscardenas72.github.io/GestionMatriculasAdmin/`. Exige que no haya cambios sin confirmar en git.
  - Ni el modo desarrollo ni el `.exe` portable se actualizan solos.
- Pendiente de hacer a mano: activar GitHub Pages en el repositorio (rama `gh-pages`), instalar una vez en cada equipo y la prueba de punta a punta con dos versiones.
- Tests: `src/test/actualizador.test.ts` y `src/components/__tests__/AvisoActualizacion.test.tsx`. 55 archivos / 708 tests en verde.

## [1.27.8] - 2026-10-13

### Cambiado

- **Las copias automáticas previas a una restauración ya no se acumulan** (fase C, punto 7; `limpiarRespaldosPrevios` en `electron/backup-store.ts`). Antes de restaurar una copia de seguridad, la app guarda sola una copia completa del estado actual en `_pre-restore`, dentro de su carpeta de datos, y nunca las borraba (en el equipo de desarrollo, 820 MB en tres copias). Regla nueva: **se conserva solo la más reciente, y esa se borra a los 30 días.** Se aplica al abrir la app y al crear una copia nueva. No afecta a las copias que se guardan a mano desde Configuración → «Guardar copia de seguridad», que siguen donde se eligió guardarlas.
- La ventana de restauración indica que esa copia se conserva 30 días.
- Tests: `src/test/backupStore.test.ts`. 53 archivos / 693 tests en verde.

## [1.27.7] - 2026-10-13

### Cambiado

- **La descarga de PDF en segundo plano va más suave** (fase C, punto 6; `src/hooks/usePdfBackgroundSync.ts`): empieza 5 segundos después de entrar y baja los PDF de uno en uno (antes, al instante y de tres en tres). No compite con el arranque en equipos modestos y gasta menos cupo de Power Automate cuando varios equipos descargan a la vez. Un equipo nuevo tarda más en tener todos los PDF en local; mientras tanto, cada PDF se sigue descargando al abrir su solicitud.
- **Tope a lo que el motor guarda en disco por su cuenta** (fase C, punto 7; `electron/cache-chromium.ts`): la caché de red queda limitada a 50 MB y la de código se vacía al arrancar si pasa de 100 MB. En el equipo de desarrollo sumaban 386 MB. No son datos del usuario.
- Tests: `src/hooks/usePdfBackgroundSync.test.ts` y `src/test/cacheChromium.test.ts`. 53 archivos / 688 tests en verde.

## [1.27.6] - 2026-10-13

### Cambiado

- **Las pantallas se cargan al entrar en ellas** (fase C, punto 5, de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`). La pantalla de entrada arranca con 0,26 MB de código en lugar de 3,6 MB; el resto se carga al elegir modo (Solicitudes, 1 MB) y al abrir cada pestaña (Matrículas Locales, Horarios, Informes y Profesorado). La primera vez que se abre una pestaña puede verse «Cargando…» un instante.
  - `exceljs` se carga solo al fabricar el Excel de certificados de becas (`becasCertificados.ts`); antes venía con la pantalla de Solicitudes.
- Tests: `src/test/tamanoPaquete.test.ts` falla si la pantalla de entrada carga más de 600 KB. 51 archivos / 681 tests en verde.

## [1.27.5] - 2026-10-13

### Cambiado

- **Cada ventana de diálogo carga solo su código** (fase C, punto 3, de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`). `src/main.tsx` ya no importa la app y los siete diálogos de golpe: carga el diálogo que pide la ventana, o la app (`src/AppPrincipal.tsx`) en la ventana principal. Un diálogo pasa de cargar 4,04 MB a entre 0,23 y 0,92 MB; las ventanas se ven igual.
  - `exceljs` se carga solo al leer un Excel (`horarioExcel.ts`, `fusionHorarios.ts`, `profesoradoArchivo.ts`); antes la arrastraban cinco diálogos sin usarla.
- Tests: `src/test/tamanoPaquete.test.ts` falla si un diálogo carga más de 1200 KB. 51 archivos / 680 tests en verde.

## [1.27.4] - 2026-10-13

### Cambiado

- **Los PDF se fabrican con una sola ventana oculta que se reutiliza** (fase C, punto 2, de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`; `electron/pdf-fabrica.ts`). Antes cada PDF creaba y destruía su propia ventana, es decir, un arranque de proceso por PDF. Afecta a todo lo que sale de HTML: horarios individuales y grupales, campañas de envío, informes, hojas de firmas y matrículas generadas en local. Los PDF son los mismos. En una prueba con 20 PDF sencillos en el equipo de desarrollo, de 4,7 s a 0,7 s.
  - Los PDF se fabrican de uno en uno, en el orden en que se piden.
  - La ventana se cierra sola al minuto de no usarse y al cerrar la ventana principal.
  - Si un PDF falla o tarda más de 5 minutos, se devuelve el error y el siguiente estrena ventana.
- Tests: `src/test/pdfFabrica.test.ts`. 51 archivos / 679 tests en verde.

## [1.27.3] - 2026-10-13

### Cambiado

- **Horarios: cada carga del historial se guarda en su propio archivo** (fase C, punto 1, de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`). El archivo vivo (`horarios-data/horarios-AA-AA.json`) guarda solo los horarios actuales y la ficha de cada carga; las entradas de cada carga van en `horarios-data/instantaneas-AA-AA/<id>.json` y solo se leen al restaurarla o abrirla. Con los datos del curso 26/27 el archivo vivo pasa de 22,4 MB a 0,9 MB, y cada lectura y cada guardado dejan de mover y duplicar esos 22 MB. La pantalla «Historial de horarios» se ve y funciona igual.
  - La conversión es automática la primera vez que se leen los horarios de un curso y deja una copia del archivo original (`horarios-AA-AA.antes-de-instantaneas.json`). Una versión anterior de la app no puede abrir el historial ya convertido: para volver atrás hay que renombrar esa copia a `horarios-AA-AA.json`.
  - Las copias de seguridad `.gmbackup` y el JSON de «Exportar historial» conservan su formato: las antiguas siguen sirviendo.
- Tests: `src/test/horariosDataStore.test.ts`. 50 archivos / 674 tests en verde.

## [1.27.2] - 2026-10-13

### Cambiado

- **El paquete que se instala pesa menos de la mitad** (fase A de `plan_GestionMatriculasAdmin_React_Vite_PWA.md`): la carpeta instalada baja de 636 MB a 289 MB y el `.exe` portable de 105 MB a 78 MB. La app funciona igual.
  - `npm run build` vacía `dist-electron/` antes de compilar (`npm run limpiar`); antes se acumulaban las compilaciones antiguas (206 archivos, 157 MB).
  - En `dependencies` solo queda `pdf-to-printer`, lo único que el proceso principal carga desde fuera. El resto ya lo empaqueta Vite y pasa a `devDependencies`, así electron-builder no lo copia por duplicado.
  - Se quita `react-pdf`, que no se usaba.
  - Informes → Exportar → Excel usa `exceljs` en lugar de `xlsx` (que tenía avisos de seguridad sin corrección); `xlsx` se desinstala.
- Tests: `src/test/tamanoPaquete.test.ts` falla si el paquete de la app supera 30 MB o incluye una librería que no sea `pdf-to-printer`; `npm run dist` lo pasa al final. 49 archivos / 665 tests en verde.

## [1.27.1] - 2026-10-09

### Cambiado

- **El archivo de notas del curso anterior se carga desde el menú de configuración** (botón del engranaje → «Notas del curso 25/26», `src/components/modals/NotasAnterioresModal.tsx`): la ventana muestra el archivo cargado (nombre, nº de matrículas y fecha) y el botón «Cargar archivo…» / «Cambiar archivo…»; si es de otro año, avisa y no lo guarda. En Solo Lectura el botón está gris. El menú muestra el nombre del archivo o «Sin cargar».
- La ficha de la solicitud ya no tiene botón de carga: si falta el archivo, el recuadro «Notas del curso 25/26» indica que se carga desde el engranaje.
- Tests: `src/components/__tests__/NotasAnterioresModal.test.tsx`. 48 archivos / 662 tests en verde.

## [1.27.0] - 2026-10-08

### Añadido

- **Solicitudes → comprobación con las notas del curso anterior** (`src/utils/comprobarNotas.ts`, `src/components/ComprobacionNotasPanel.tsx`): en la ficha de cada solicitud en **Pnte. Tramitación** y **Pnte. Validación** aparece el recuadro «Notas del curso 25/26», que compara la matrícula con el CSV de notas de Delphos (`datNotasAA-AA.csv`, se carga una vez por curso y la app lo recuerda; si es de otro año, avisa y no lo guarda). Avisa de: suspensas o «No presentado» que no están como «Asignatura (Nº)» Pendiente, pendientes que en realidad están aprobadas («Ya superada», aprobada…), curso o marca de repetidor que no cuadran con las suspensas, alumnos sin ninguna nota final (abandono) y alumnos que no aparecen en el archivo. Reglas: nota final = Extraordinaria si es numérica (un «No presentado» en la Extraordinaria no anula la Ordinaria); Profesionales promociona con 2 suspensas como máximo y Elementales con 1, si no repite el curso completo; el repetidor de 6º EP solo cursa las suspensas como «(6º)» Pendiente y el de 4º EE repite todo; de 4º EE a 1º EP no pasan pendientes; 1º EE no se comprueba y en 1º EP quien no aparece es alumno nuevo.
- **No se puede tramitar con avisos sin resolver**: «Aprobar y tramitar» y «Documentación recibida — Tramitar» quedan bloqueados mientras haya avisos o cambios de asignaturas sin guardar. Cada aviso trae su salida: «Añadir como pendiente», «Pasar a Pendiente», «Quitar de la matrícula» (o «Corregir todo»), «Preparar texto para pedir documentación», «Buscar en las notas» y «Es correcto así» con motivo opcional. Al guardar, el **motivo** de cada corrección se añade a las Notas del Administrador, que van en el correo de «Pedir documentación»; Local se actualiza con la sincronización de siempre.
- El archivo de notas y las decisiones se guardan por curso en `notas-anteriores/` (`electron/notas-anteriores-store.ts`, hook `useNotasAnteriores`).
- El emparejamiento por nombre compara nombre y apellidos por separado, con erratas pequeñas («Elema/Elena», «José Mª/José María», «Zi Xuan/Zixuan»), para no confundir a dos hermanos.
- Tests: `src/utils/comprobarNotas.test.ts` y `src/components/__tests__/ComprobacionNotasPanel.test.tsx`. 47 archivos / 658 tests en verde.

### Corregido

- **Solicitudes → «Guardar cambios» de asignaturas** (`src/components/SolicitudDetail.tsx`): tras guardar no se volvían a leer las asignaturas de la nube, así que las añadidas seguían como nuevas, el botón no desaparecía y un segundo guardado las duplicaba.

## [1.26.0] - 2026-10-08

### Añadido

- **Informes → «Becas»: Excel para los certificados de becas de Enseñanzas Profesionales** (`src/components/modals/CertificadosBecasModal.tsx`, `src/utils/becasCertificados.ts`, `src/utils/becasNotas.ts`): se carga el listado de solicitantes del organismo (DNI, Orden, Nombre, Expediente, Prueba de acceso) y el CSV de notas del curso anterior exportado de Delphos (`datNotasAA-AA.csv`), y la app rellena el resto con la matrícula del curso en vigor y el plan de estudios. El Excel conserva los títulos exactos de la plantilla de Word (hoja `Hoja1`, tabla `Tabla1`, incluida la errata «Curos Anterior») para seguir haciendo la combinación de correspondencia, y añade una hoja «Incidencias» (Pendiente/Decidido). Reglas: nota final = Extraordinaria si es numérica (un «No presentado» en la Extraordinaria no anula la Ordinaria; 2,5 solo si no hay ninguna nota), aprobada con ≥ 5, matriculadas = todas menos convalidadas (también las pendientes), al repetidor se le toma el mismo curso como anterior, 1º → N/A y nota de la prueba de acceso. La matrícula se busca por DNI (y por nombre si no aparece, con aviso); las notas, por nombre dentro de la especialidad.
- **Revisión a mano de los «A revisar»** (`src/components/modals/RevisarBecaDialog.tsx`): las cápsulas de recuento filtran la tabla (Solicitantes, Completos, A revisar, Decididos por ti) y cada alumno abre una ficha con su listado, su matrícula, sus notas asignatura por asignatura y todas las salidas para cada aviso (qué DNI usar, otra matrícula u otras notas con buscador, datos a mano, qué hacer con cada asignatura sin nota, corregir cualquier columna). Las decisiones se recuerdan por curso en el equipo.
- **Plan de estudios de Enseñanzas Profesionales** (`src/data/planEstudiosEP.ts`): horas semanales por asignatura, curso y especialidad (incluido Piano, del documento de la Consejería de oct-2025); el nº de asignaturas por curso y ciclo y las horas se calculan.
- Tests: `src/data/__tests__/planEstudiosEP.test.ts` (cuadra con la hoja oficial y con el catálogo de Delphos) y `src/utils/__tests__/becasCertificados.test.ts`. 45 archivos / 625 tests en verde.

## [1.25.0] - 2026-09-28

### Cambiado

- **Profesorado → Grupos de correo: la regla de la CCP se amplía** (`src/utils/profesoradoCorreo.ts:FAMILIAS_CCP/funcionesCCP`): entra en la CCP todo el que en su campo `Cargo` lleve **Dirección, Secretaría, Jefatura o Coordinación** de cualquier tipo — antes solo Equipo Directivo, Jefaturas de Departamento y Coordinación de Formación. Cubre `Director/a`, `Dirección`, `Secretario/a`, `Jefa de Estudios`, `Jefatura de Departamento`, `J. Dep.`, `Jefa de Área`, `Coordinación de Formación`, `Coord. Bienestar y protección`, `Coor. de Aula`… y sigue valiendo el texto libre (`Subdirector`, `FC`, `Profesora`, etc. siguen fuera). Cada familia aporta como mucho una etiqueta: «Jefa de Estudios» → `Jefatura de Estudios` (no la genérica `Jefatura`) y «Coordinadora de Formación» → `Coordinación de Formación` (no `Coordinación`). Claustro conserva su regla (en activo con clases y alumnado).
- **Profesorado → Grupos de correo: al guardar la ficha manda la regla sobre el retoque viejo** (`src/screens/ProfesoradoScreen.tsx:handleGuardarFicha`, `src/utils/profesoradoCorreo.ts:sinEnAjuste`): si el `Cargo` de la persona cambia, se le quita su marca manual de CCP y vuelven a mandar el cargo nuevo y el resto de la ficha; lo mismo al pulsar **Cargar lista** (`electron/profesorado-store.ts:profesoradoReemplazar` con `sinCargoDeCCPcambiado`). Los retoques del Claustro no dependen del cargo y se conservan (solo les sigue el renombrado de siempre).
- **Hojas de firmas del Claustro sin aula** (`src/components/modals/HojasFirmasModal.tsx`): la hoja de firmas del Claustro ya no dibuja el recuadro de aula bajo el nombre; el aula solo aparece en la hoja de Asistencia diaria.

### Añadido

- Tests de la regla de grupos y de los retoques: `src/utils/__tests__/profesoradoCorreo.test.ts` (etiquetas por familia, casos que antes no entraban, negativos, `sinEnAjuste`) y nuevo `src/test/profesoradoStore.test.ts` (los retoques de CCP/Claustro al reemplazar la lista con la pestaña Profesorado). 43 archivos / 558 tests en verde.

## [1.24.0] - 2026-09-25

### Añadido

- **Informes → Profesorado: campos de Horario complementario insertables** (`InformesScreen → Añadir campo → Horario complementario`): 17 campos nuevos en modo profesorado — `Horario complementario` (resumen `TIAL jue. 15-16 · …`), un campo por código del formulario (`TIAL`/`TIF`/`RD`/`PEM1-5`/`LJD`/`LCCP`/`LCBP`/`LCFTD`/`LCOP`/`AFI`/`OTROS` con `día horario`, p. ej. `Jueves 15:00-16:00`) y `Clases de apoyo` (`Actividad · aula · día · horario`). Provienen de `Profesorado → Horario complementario` (`complementario[curso].porProfesor`) del curso activo. Filtrables (`igual/contiene/distinto/vacío/no_vacío/en_lista`), ordenables, agrupables y exportables (CSV/XLSX/PDF). Implementado en `src/data/informesConfig.ts:CAMPOS_PROFESORADO_COMPLEMENTARIO`, `src/api/types.ts:CampoKeyComplementario/FilaInforme` y `src/utils/informeProfesorado.ts:buildFilasProfesorado`.

### Cambiado

- **Informes → Profesorado: el sustituto hereda unidad y horario complementario del titular** (`src/utils/informeProfesorado.ts:buildFilasProfesorado`): si un profesor es sustituto temporal (`sustitucionAbierta` del titular apunta a su `id`), su fila muestra `prof_unidad` y todos los campos `prof_comp*` del titular (varios titulares → unidades combinadas `PI-FAA, VC-GUIT` y complementarios fusionados por código + apoyo concatenado). Al terminar la sustitución (`hasta < hoy`) vuelve a su unidad/complementario propios. No afecta a carga docente (`prof_clases/horas`), que sigue a nombre del titular según el flujo temporal.

## [1.23.0] - 2026-09-23

### Añadido

- **Zoom de la interfaz en Configuración**: slider 70%–150% (`ConfigScreen → Apariencia → Zoom de la interfaz`) con botones `−`/`+` y `100%`. Persiste en `localStorage:app-zoom` y se aplica antes del primer render. Atajos como en navegador: `Ctrl+Rueda` (rueda del ratón), `Ctrl +` / `Ctrl -` y `Ctrl 0` (reset). Usa `webFrame.setZoomFactor` nativo de Electron (recalcula `vh/vw`, `flex` y `h-screen` para que todas las cajas ajusten dinámicamente su alto al nuevo tamaño de ventana) con fallback CSS `zoom` y `resize` dispatch para virtualizers. Funciona en ventana principal y diálogos (`hash`).
- **Altura dinámica tras zoom**: visores PDF `h-[500px]` → `h-[60vh] max-h-[700px] min-h-[300px]` (`SolicitudDetail`, `LocalDetail`) para que también escalen con la ventana.

## [1.22.3] - 2026-09-23

### Añadido

- **Informes — campo Observaciones**: `docFaltante` (`cr955_docfaltante`) aparece ahora como **Observaciones** en `CAMPOS_META` y nuevo `asigObservaciones` (`cr955_Observaciones` de la asignatura) en `CAMPOS_ASIGNATURA`. Ambos son insertables (`Añadir campo` → Matrícula / Asignaturas matriculadas) y filtrables (`igual/contiene/distinto/vacío/no_vacío/en_lista`).

### Corregido

- **Anulación `Sí` se perdía al reiniciar**: `AdminListarSolicitudes` no incluía `cr955_anulacion, cr955_ampliacion, cr955_ampliada, cr955_repetidor, modifiedon` en `$select`, así que `mapSolicitud` devolvía `false` y el sincronismo automático sobreescribía el `true` local. Ahora `$select` incluye esos campos (doc actualizado), `mapSolicitud` distingue `undefined` (no devuelto) de `false`, y los merges `actualizadas`/`handleActualizarDesdeNube` preservan `local.anulacion` cuando la nube devuelve `undefined`. Tras `Subir a la nube` se actualiza `_nubeModificadoEn` para evitar carrera.

## [1.22.2] - 2026-09-22

### Mejorado

- **Hojas de firmas del profesorado (Claustro y Asistencia diaria)**: recuadros de firma maximizados con el menor espacio entre ellos (rejilla 5×4 en A4 apaisado con `column-gap`/`row-gap` de 1,6 mm y recuadro a `width: 100%`/`flex: 1`).
  - El **nombre del profesor va dentro del cuadro**, seguido de la **especialidad entre paréntesis** y del **aula que ocupa** (`Aula: …`). Si hay varias aulas ese día se listan separadas por comas y ordenadas; también se recogen las aulas del horario complementario (apoyo) y, en sustituciones temporales, las del titular. Sin aula no se muestra la línea.

## [1.22.1] - 2026-09-21

### Cambiado

- **Profesorado completo en modo Solo Lectura**: quien entra en Solo Lectura puede usar todas las funciones de la pestaña Profesorado igual que Administrador: cargar la lista, crear y editar fichas, bajas y sustituciones, asignar alumnos, horario complementario, Claustro y CCP, importar y exportar, marcar profesores, enviar correos y guardar los firmantes por defecto de las hojas de firmas.
  - El resto de pestañas siguen con las mismas limitaciones de siempre en Solo Lectura.

## [1.22.0] - 2026-09-21

### Añadido

- **Hojas de firmas del profesorado** (pestaña Profesorado → botón «Hojas de firmas»): A4 apaisado, con los logos del centro y las páginas numeradas («Página X de Y»). Cada profesor sale numerado, con su nombre y un recuadro de firma de 40 × 20 mm (20 por hoja). Vista previa en la propia ventana y botones «Imprimir» y «Guardar PDF».
  - **Claustro**: fecha del Claustro y subtítulo libre con el concepto. Salen marcados los firmantes por defecto (el Claustro de los correos), que se pueden marcar o desmarcar para esa vez o guardar como nuevos firmantes por defecto sin cambiar el Claustro de los correos. Se guardan también en «Exportar JSON» y en las copias de seguridad.
  - **Asistencia diaria**: de lunes a viernes, un día suelto o la semana entera, cada día en hoja aparte. Salen por orden alfabético quienes ese día tienen clases o alguna hora de horario complementario (se entienden los días escritos a mano: «X», «mi.», «L y X», «M-X»…). Con una baja temporal firma quien sustituye, con la nota «Sustituye a …».
  - Nuevo apartado en la guía de Ayuda de la pestaña.

### Mejorado

- **Carga de PDF del horario complementario**: los PDF que se quedan fuera aparecen listados con el motivo (sin profesor reconocido, sin marcar, repetido, hay uno más nuevo…). Un PDF que no se puede leer (escaneado o estropeado) se puede cargar igualmente eligiendo su profesor, para rellenarlo a mano. Se puede cargar un PDF suelto (rectificado o fuera de la carpeta) sobre un profesor, y se avisa antes de sustituir un horario retocado a mano o de dejar a alguien sin datos.
- **Nombrar sustituto**: al crear la ficha de un sustituto nuevo se hereda lo que tiene el titular, se sugieren los valores ya usados en el profesorado y se avisa si falta el correo o no tiene formato válido.

## [1.21.1] - 2026-09-18

### Corregido

- **La ventana ya recuerda su tamaño al restaurarla**: al salir de pantalla completa (o al volver a abrir la aplicación) vuelve al último tamaño y posición que tenía sin maximizar, en lugar de seguir ocupando toda la pantalla.
  - Antes, mientras estaba maximizada se guardaba un tamaño vacío y se perdía la posición; además se anotaban medidas «a medias» durante la animación de maximizar.
  - Ahora el tamaño restaurado y la marca de «maximizada» se guardan por separado, también al maximizar y al restaurar, y se escribe el archivo una sola vez cuando se termina de mover o redimensionar.
  - Si venías de la versión anterior con el tamaño perdido, la primera vez se abre a 1280 × 800 y a partir de ahí recuerda el que le des.

## [1.21.0] - 2026-09-18

### Añadido

- **Sustituciones temporales del profesorado** (bajas laborales durante el curso), en la ficha de cada profesor de la pestaña Profesorado:
  - Botón **«Nombrar sustituto»**: se elige a quien suple al titular (de la lista o creando su ficha), con fecha de inicio, fecha de fin opcional y motivo.
  - El titular **sigue siendo el titular**: no se toca el Excel de horarios (las clases siguen a su nombre) ni la unidad de su alumnado.
  - El sustituto temporal **no aparece** en el desplegable de profesores del Excel de horarios, no se le pueden asignar alumnos y no cuenta en el aviso de «profesores sin clases».
  - Se revierte de dos maneras: **«Se reincorpora»** (vuelve el titular) o **«Cambiar de sustituto»** (el sustituto causa baja y entra otro); la sustitución que termina se guarda con sus fechas en el **historial** de la ficha.
  - Una sustitución con fecha de fin se cierra sola ese día.
  - Las fichas y el historial sobreviven a «Cargar lista» del CSV, a «Exportar/Importar JSON» y a la copia de seguridad.
- **Botón «Ayuda» en la pestaña Profesorado**: abre una guía completa en ventana emergente, pensada para quien no conoce la aplicación, con 10 apartados plegables (tutor y unidad, cargar la lista, moverse por la tabla, la ficha, las dos clases de sustitución, horario complementario, correos, Listado Horarios.Delphos, avisos de coherencia y copias de seguridad) y un resumen del curso.
- **Correos al Claustro y a la CCP con bajas temporales**: los recibe el titular de baja **y** su sustituto. El sustituto entra en el Claustro por las clases del titular y en la CCP si el titular tiene cargo de CCP; en la lista de destinatarios se ve el motivo («De baja temporal», «Sustituye a …»).

- **Informes: numerar las páginas del PDF** («Página X de Y» en la esquina inferior derecha), como casilla de la vista previa desactivada por defecto y guardable en el informe.

### Cambiado

- El botón **«Sustituir»** de Profesorado pasa a llamarse **«Sustituir titular»** y explica que es el cambio de titular de inicio de curso, para no confundirlo con la sustitución temporal.

## [1.20.0] - 2026-09-17

### Añadido

- **Listado Horarios.Delphos de los profesores marcados**: si en Profesorado se marcan profesores con la casilla de la tabla, el botón muestra cuántos hay y el listado (tabla, PDF y exportación) solo trae sus clases y su horario complementario.
  - Sin ningún profesor marcado salen todos, como hasta ahora.
  - Un aviso en la cabecera del listado indica que está limitado a los marcados (con sus nombres al pasar el ratón).
  - La selección no se guarda en el informe: desde la pestaña Informes salen todos.

## [1.19.0] - 2026-09-17

### Añadido

- **Horario complementario del profesorado** (horas no lectivas) en la pestaña Profesorado:
  - Botón para leer los PDF del formulario «Comunicación horario complementario» de una carpeta y asignar cada uno a su profesor.
  - En la ficha lateral se ve con los códigos del formulario (TIAL, TIF, RD, PEM…) y se puede retocar o rellenar a mano (útil con los PDF escaneados).
  - Se guarda por curso escolar, no se pierde al «Cargar lista» y sigue al profesor si se renombra.
  - Entra en «Exportar/Importar JSON» y en la copia de seguridad (al fusionar mandan los datos del equipo).
- **Botón «Listado Horarios.Delphos»** en Profesorado: abre la pantalla de Informes con ese listado (clases de cada profesor con día y horas) y, bajo cada profesor, su horario complementario, listo para pasarlo a Delphos.
  - Se puede elegir qué informe usa («Informe vinculado») y los cambios de columnas, filtros u orden se guardan en él.
  - En la vista previa del PDF se puede incluir o quitar el horario complementario y los profesores sin clases.
- **Informes: filtro directo de anulación** en la barra superior con tres opciones: **No anulados**, **Anulados** y **Ambos**.
  - Por defecto se muestran solo los **no anulados**; «Ambos» se guarda con el informe.
  - El filtro se ve en las cápsulas de «Filtros» y sale en el PDF. También está en el Listado Horarios.Delphos.

## [1.18.2] - 2026-09-15

### Corregido

- **Copia de seguridad: faltaba quién forma el Claustro y la CCP.** La copia guardaba las fichas del profesorado pero no los cambios hechos a mano en la ventana «Claustro y CCP» ni la fecha de la última carga. Ahora guarda lo mismo que «Exportar JSON» de la pestaña Profesorado.
- **Al restaurar una copia se borraban los cambios de Claustro y CCP del equipo.** Ya no:
  - Con «Reemplazar» se ponen los de la copia.
  - Con «Fusionar» se mantienen los del equipo y solo se añaden los de profesores que no tenían ningún cambio.
  - Las copias antiguas, que no los traen, dejan intactos los del equipo.

## [1.18.1] - 2026-09-15

### Corregido

- **Listados (Informes): faltaban los campos «Ampliación» y «Anulación»** en el botón «+» para añadir columnas. Ya aparecen en el grupo «Matrícula», como campos Sí/No que también se pueden filtrar.
- La columna «Ampliación» salía vacía en las matrículas guardadas en el equipo: ahora recoge su valor.

## [1.18.0] - 2026-09-15

### Añadido

- **Ventana «Claustro y CCP»** en la pestaña Profesorado (botón «Claustro y CCP» y última opción del menú «Enviar correo»). Sirve para decidir quién forma cada grupo:
  - Dos pestañas, Claustro y CCP, con el número de personas de cada grupo.
  - Todo el profesorado en activo con una casilla. De entrada sale marcado según la regla de siempre (Claustro: tiene clases y alumnado este curso; CCP: su cargo).
  - Lo que cambies a mano se señala con «Añadido a mano» o «Quitado a mano» y se puede devolver a automático, persona a persona o el grupo entero.
  - Buscador, filtro (todos, dentro, fuera o cambiados a mano) y botones para meter o sacar de golpe a los de la lista.
  - Los cambios a mano se respetan aunque cambien los horarios o los cargos, se cargue otra lista o se renombre a alguien. Las bajas nunca reciben los correos del grupo.
- **Exportar e importar toda la pestaña en .json**: fichas (también las bajas), sustituciones, campos retocados a mano, quién forma el Claustro y la CCP y los datos de la última carga. Al importar se comprueba el archivo, se resume lo que trae y se pide confirmación; se guarda una copia y «Deshacer carga» lo revierte.

### Cambiado

- **Desplegable «Import/Export»** en la barra de Profesorado, que reúne Importar JSON, Exportar JSON y Exportar CSV. En modo solo lectura no aparece «Importar JSON».

## [1.17.0] - 2026-09-15

### Añadido

- **Botón «Enviar correo» en la pestaña Profesorado**, con tres opciones:
  - **Claustro**: el profesorado en activo que tiene clases y alumnado este curso.
  - **CCP** (Comisión de Coordinación Pedagógica): Equipo Directivo, Jefaturas de Departamento y Coordinación de Formación. Se reconocen por su cargo aunque esté escrito de formas distintas («J. Dep.», «Jefa de Estudios / Adjunta»…).
  - **Profesores marcados**: la tabla tiene ahora una casilla por profesor (y otra en la cabecera para marcar a todos los que se ven con los filtros). Al marcar a alguien aparece una barra con «Quitar marcas» y «Enviar correo».
- **Ventana de envío al profesorado**: asunto ya rellenado y editable («Claustro — Curso 26/27», «CCP — Curso 26/27»…), mensaje con formato, documentos adjuntos, vista previa y lista de destinatarios para quitar o añadir personas. Avisa de quién no tiene correo en su ficha. Cada correo saluda a su destinatario por su nombre.
- **Ventana «Nuevo profesor»**: el botón «+ Nuevo» abre una ventana con todos los datos de la ficha (solo el nombre es obligatorio). Sugiere especialidades, departamentos y cargos ya usados, y avisa si el profesor ya existe.

### Corregido

- El botón «+ Nuevo» de Profesorado no hacía nada.

### Cambiado

- El editor de mensajes con formato de la campaña de horarios es ahora una pieza común que comparten las ventanas de envío.

## [1.16.0] - 2026-09-15

### Cambiado

- **Un único sistema de envío de correos**: todos los correos de la app (horarios individuales y por remesa, matrícula tramitada, documentación requerida, reenvío desde Local y ampliación) salen por un solo Flow de Power Automate, **AdminEnviarEmail** (el antiguo de horarios, renombrado). Solo cambian el asunto, el cuerpo y los adjuntos.
- **Campo «Asunto» en cada ventana de envío**, ya rellenado y editable. El Flow añade «(Secretaría)» al final. El asunto de los horarios usa el Curso Escolar en vigor (p. ej. «Horario de clases — Curso 26/27»).
- **Configuración**: los campos «AdminEnviarEmailAmpliacion» y «AdminEnviarEmailHorario» se sustituyen por uno solo, «AdminEnviarEmail (todos los correos)». La dirección que ya estaba guardada para horarios se aprovecha sola.
- **Tramitar y Pedir documentación funcionan en dos pasos**: primero se cambia el estado y después se envía el correo. Si el correo falla, la ventana no se cierra, avisa de que el estado ya está guardado y ofrece «Reintentar envío del correo», que solo manda el correo.
- **El historial de envíos de horarios** guarda también el asunto de cada remesa.
- **Las pestañas Local, Informes, Horarios y Profesorado** muestran su nombre al lado del icono cuando la ventana mide 1440 píxeles o más. En ventanas más estrechas se queda solo el icono (con el nombre al pasar el ratón), para que quepa el buscador.

### Corregido

- Con poco ancho de ventana, «Pnte. Tramitación» y «Pnte. Validación» ya no se parten en dos líneas.
- Si fallaba el correo de una ampliación o el reenvío desde Local, no se avisaba. Ahora sale un mensaje con el motivo.

## [1.15.0] - 2026-09-11

### Cambiado

- **Horarios se reorganiza en tres pestañas a todo el ancho**: *Excel de Horarios*, *Horarios Individuales* y *Listados por Asignaturas*. Antes estaban dentro de la columna derecha y la pantalla «saltaba» al cambiar de una a otra. La lista de alumnos queda debajo, ya sin los botones «Cargar otro Excel» ni la papelera de borrar horarios.
- **Nueva pestaña «Excel de Horarios»**, que reúne todo el ciclo del Excel que antes estaba repartido entre Horarios y Alumnado Fantasma, en tres apartados numerados:
  1. **Alumnado fantasma**: crear a mano o importando un Excel/CSV, las fechas del selector «Sustituye al alumno fantasma» de Local (plegadas en una línea) y la lista completa. En la lista **solo se desplazan las filas**: la cabecera, el formulario, los contadores y los filtros se quedan fijos.
  2. **Generar el Excel**: un único botón, que dice «Generar Excel» o, si ya hay horarios cargados, «Generar Excel actualizado» (es la misma operación). Muestra la fecha del último Excel generado e incluye «Comprobar clases huérfanas». La sustitución de los alumnos fantasma vinculados funciona igual que siempre.
  3. **Cargar el Excel relleno**: cargar, «Comprobar coherencia Local ↔ Horario» y qué carga está activa (nombre, fecha y nº de alumnos). «Borrar horarios cargados» queda discreto al pie.
  - Con la ventana ancha (desde 1024 píxeles) van en dos columnas; más estrecha, una debajo de otra.
- **«Historial de horarios» e «Historial de envíos» pasan a ser botones fijos** a la derecha de las pestañas, visibles desde las tres. El de envíos lleva su contador y, al pulsarlo otra vez, vuelve a la pestaña donde estabas.
- **Desaparece la pestaña Alumnado Fantasma** y su asistente de pasos: todo su contenido está en *Excel de Horarios*. El aviso naranja de fantasmas sin sustituir sale ahora en el icono de Horarios y en la pestaña *Excel de Horarios*.
- **Al entrar en Horarios** se abre *Horarios Individuales* si hay horarios cargados, y *Excel de Horarios* si no los hay. *Horarios Individuales* y *Listados* sin datos ofrecen el botón «Ir a Excel de Horarios».
- **«Borrar horarios cargados» ahora borra de verdad** los horarios guardados del curso; el Historial de horarios se conserva y permite restaurarlos. La papelera anterior solo los ocultaba hasta volver a entrar.
- **En modo Solo Lectura**, Generar, Cargar y Borrar aparecen en gris.
- Después de cargar un Excel te quedas en *Excel de Horarios*, con el resumen de la carga y un enlace para ver los horarios individuales.

### Corregido

- La guía «¿Cómo funciona?» decía que cargar un Excel «nunca borra» horarios. En realidad sus horarios **sustituyen** a los guardados, y lo anterior queda en el historial. La guía, los avisos de la ficha de Local y la documentación ya hablan de la nueva ubicación en lugar del «paso 3 del asistente».

### Notas técnicas

- El código de la pestaña está en `src/components/excelHorarios/` (`ExcelHorariosPanel`, `CrearAlumnadoFantasma`, `ListaAlumnadoFantasma`, `GenerarExcelHorarios`, `CargarExcelHorarios`). Se eliminan `TemporalesScreen.tsx` y `AsistenteTemporalesModal.tsx`.
- La fecha del último Excel generado se sigue guardando en el mismo estado del antiguo asistente (`fechaExcelGenerado`), así que no se pierde la que ya hubiera.

---

## [1.14.0] - 2026-09-10

### Añadido

- **El profesorado tiene pestaña propia y deja de ser una simple lista de nombres.** Sale del menú de *Alumnado Fantasma* y pasa a la barra de pestañas, al lado de Alumnado Fantasma. Ahora cada profesor tiene **ficha completa**: apellidos y nombre, especialidad, unidad, teléfono, correo, departamento y cargo.
  - **Tabla** con buscador, orden por cualquier columna y filtros por especialidad, departamento, cargo y estado (en activo / bajas archivadas).
  - **Ficha lateral** con los datos editables, sus clases del curso y sus acciones.
  - Se puede **dar de alta** un profesor a mano y **darlo de baja**. Una baja se **archiva, no se borra**, para que los horarios de cursos pasados sigan teniendo sentido.
  - **Exportar a CSV** lo que se esté viendo.
- **Cargar el archivo del centro ahora reemplaza la lista entera**, en vez de ir añadiendo nombres. Antes de tocar nada se muestra una **pantalla de revisión** con las altas, las bajas, los cambios campo a campo y los que quedan igual, más tres avisos:
  - profesores que se dan de baja y **tienen clases guardadas** en el curso, con el detalle de cuántas;
  - profesores que **cambian de unidad** y cuántos alumnos arrastran con ellos;
  - datos que habías **corregido a mano** y que el archivo devolvería a su valor original.
  - Si algo sale mal, **«Deshacer carga»** vuelve a la lista anterior.
- **El lector del archivo entiende el CSV real del centro.** Antes fallaba con él en tres cosas: ahora detecta el **separador** (`;`, coma o tabulador), detecta la **codificación** (UTF-8 o Windows-1252, que es la que hacía que se leyera «Albar?s» en vez de «Albarés») y **descarta las filas de relleno** del final, incluida la del volcado de todos los correos. También recorta los espacios sobrantes de cada campo. Sigue admitiendo Excel además de CSV.
- **Tutor/a y Unidad de cada matrícula.** El tutor es el profesor que le da la clase de **Instrumento**, y la matrícula toma como unidad la **unidad de su tutor**. Va por matrícula y no por alumno: quien tiene doble especialidad son dos matrículas, cada una con su tutor y su unidad.
  - **Informes**: dos columnas nuevas, **Tutor/a** y **Unidad**, en los dos modos. Se pueden filtrar, ordenar y **agrupar por unidad**, que es lo que permite sacar listados de clase.
  - **Local**: la unidad aparece en el encabezado de la ficha, junto al Tutor/a.
- **Asignar alumnos a un profesor.** Para cuando llega el interino que aún no se había personado: desde su ficha se listan las matrículas del curso **sin profesor de Instrumento**, ya filtradas por su especialidad; al confirmar pasan a tenerlo como tutor y **heredan su unidad**. Queda registrado en el historial de horarios.
- **Cruces con Horarios y Matriculación** en la pestaña nueva:
  - **clases, alumnos y tutorías** de cada profesor en el curso activo, como columnas ordenables;
  - **avisos de coherencia**: matrículas sin profesor de Instrumento, profesores que imparten Instrumento y no tienen unidad, profesores sin ninguna clase y —como red de seguridad— nombres del horario que no estén en el profesorado;
  - **cobertura por especialidad**: alumnos matriculados frente a profesores que la imparten, con la ratio.
- **Informes del profesorado.** En *Informes*, junto a *Por alumno* y *Por asignatura*, hay un tercer modo: **Profesorado**. Cada fila es un profesor/a en vez de un alumno, y todo lo demás funciona igual que siempre (filtros, orden, agrupar, ocultar columnas, anchos, exportar a CSV/Excel y vista previa PDF).
  - **Columnas de ficha**: apellidos y nombre, especialidad, unidad, departamento, cargo, correo, teléfono, en activo, sustituido/a por y las fechas de la sustitución.
  - **Columnas de carga docente**, calculadas cruzando la ficha con los horarios guardados del curso: n.º de clases, n.º de alumnos, n.º de tutorías, horas semanales, asignaturas, aulas y días con clase.
  - Las **horas semanales cuentan tramos, no clases**: una clase colectiva figura una vez por cada alumno del grupo, pero el profesor solo la da una vez, así que se cuenta una sola vez. Los días salen en el orden de la semana, no por alfabeto.
  - **Cuatro informes predefinidos nuevos**: *Directorio del profesorado*, *Carga docente del profesorado*, *Profesorado por departamento* (agrupado) y *Tutorías por unidad*.
  - En este modo no aparece el botón **«Editar»**: las fichas se cambian desde la pestaña Profesorado. El **Excel de horarios** sigue exigiendo el modo *Por asignatura*.
- El **correo** de cada profesor se guarda y se ve en la ficha. De momento no se envía nada desde la app.

### Cambiado

- **La copia de seguridad guarda la ficha completa del profesorado**, no solo los nombres. Las copias antiguas se siguen pudiendo restaurar: sus nombres entran como fichas con el resto de campos vacíos.
- **Sustituir profesorado** se hace ahora desde la pestaña Profesorado. Funciona igual que antes, pero quien sale queda **archivado** en vez de desaparecer.
- El paso 2 del asistente de *Alumnado Fantasma* ya no sube el CSV: lleva a la pestaña Profesorado.

### Notas técnicas

- El profesorado pasa a vivir en `profesorado.json`. La lista de nombres que consumen el Excel de horarios, la validación de la carga, Informes y las sustituciones se **deriva** de esas fichas, así que nada de eso cambia de comportamiento.
- **Migración automática**: al abrir esta versión por primera vez, los nombres que hubiera en `horarios-config.json` se convierten en fichas. No se pierde nada.

---

## [1.13.0] - 2026-09-08

### Añadido

- **El alumnado con «Anulados» = Sí queda fuera de todo el módulo de Horarios.** Un alumno anulado ya no se considera alumnado del centro, así que desaparece de los procesos aunque se anulara *después* de generar o rellenar el Excel:
  - **Listados por asignaturas** (versiones *Alumnado* y *Profesorado*): no aparece.
  - **Correos** (campaña masiva y envío individual del horario): ni se le envía a él, ni sale en los documentos comunes adjuntos (listado de alumnado).
  - **Horarios Individuales**: tampoco figura en la lista.
  - **Listado de grupos** (documento grupal en pantalla): tampoco aparece, incluso al visualizar un **snapshot del historial** de horarios.
  - El **Excel de horarios** ya lo descartaba al generarse; ahora el descarte es coherente en toda la carga ya leída.
  - El cruce usa el **nº de orden** de la matrícula (inmune a erratas de nombre) y, si el horario no lo trae, el nombre. Un alumno con **dos instrumentos** conserva el que sigue activo aunque el otro esté anulado.

---

## [1.12.0] - 2026-09-07

### Añadido

- **Se pueden dejar fuera del Excel de horarios las asignaturas convalidadas** (*Alumnado Fantasma → Paso 2 → Generar Excel de horarios*). Una asignatura *Convalidada* no la cursa el alumno, así que el profesorado no tiene por qué ponerle horario:
  - Casilla nueva **«No incluir las asignaturas convalidadas»** en la ventana de configuración del Excel. **Viene desmarcada**: si no se toca, el Excel sale exactamente igual que hasta ahora.
  - Solo afecta al estado *Convalidada*. Las asignaturas *Simultaneada*, *Pendiente* o *Solicitud de Convalidación* siguen apareciendo.
  - El descarte se hace **en el propio generador del Excel** (igual que el de las matrículas anuladas) y el recuento del aviso del Asistente cuadra con lo que lleva el archivo. Si al marcarla no quedara ninguna asignatura, avisa en vez de generar un Excel vacío.

- **La fila de títulos de columna del PDF de Informes se puede repetir o no en cada hoja**. Casilla **«Repetir los títulos de columna en cada hoja»** en la ventana de configuración del PDF (vista previa). Marcada por defecto —como se comportaba hasta ahora—; al desmarcarla, los títulos salen solo una vez, al principio del documento.

- **El ancho de cada columna del PDF de Informes se ajusta arrastrando en la propia vista previa**. Basta con poner el ratón en la separación entre dos títulos de columna y arrastrar:
  - El ancho cambia **mientras se arrastra**, sin esperas.
  - Lo que gana una columna se lo cede la de su derecha, así que el total sigue cuadrando con el ancho de la hoja y nada se sale del papel. Ninguna columna puede bajar del 3 % para que no desaparezca.
  - Botón **«Anchos automáticos»** para volver al reparto calculado según el contenido.
  - Los tiradores existen **solo en la vista previa**: el PDF que se guarda o se imprime sale limpio, solo con los anchos elegidos.

- **Botón «Guardar configuración» en la vista previa del PDF**. Guarda en el informe el título, el subtítulo, qué datos salen en la cabecera, si los títulos de columna se repiten en cada hoja y **el ancho de cada columna**, para que la próxima vez que se abra ese informe salga igual:
  - Se enciende solo cuando hay algo sin guardar; cuando ya está todo guardado, pone «Configuración guardada».
  - Los anchos se guardan **por columna**, así que aguantan aunque después se reordenen las columnas. Si se añade o se quita una columna, ese reparto ya no cuadra y se vuelve solo al automático.
  - Funciona también con los informes predefinidos de fábrica (ver más abajo).

### Cambiado

- **Las columnas del PDF de Informes se reparten el ancho según el dato, no según el título.** Antes el ancho lo mandaba el título de la columna (que nunca se partía), y una columna como «Especialidad» con datos cortos («Piano») le robaba sitio a otra como «Email» con direcciones largas. Ahora:
  - Se mide el contenido de cada columna y se usa el **percentil 90** de las longitudes, para que un dato suelto larguísimo no acapare la hoja.
  - El título cuenta solo como un **mínimo pequeño** (calculado sobre su palabra más larga, para que no salga partido por la mitad) y, si hace falta, se reparte en dos líneas.
  - Hay un mínimo y un tope por columna: ninguna queda ilegible ni se come la hoja entera.
  - Además, una fila de datos ya no se parte entre dos hojas.

- **La versión guardada de un informe predefinido manda sobre la de fábrica.** Los informes predefinidos viven en el código y no se les podía guardar nada. Ahora, al guardar la configuración del PDF de uno de ellos, se guarda una copia propia **con el mismo nombre e identificador**, y la aplicación da preferencia a esa copia: el informe sigue apareciendo **una sola vez** en las listas (también en el Paso 2 del Asistente), y al eliminarlo vuelve el predefinido de fábrica original.

---

## [1.11.1] - 2026-09-07

### Corregido

- **El alumnado anulado ya no sale en el Excel de horarios**: las matrículas marcadas como *Anulada* se colaban en el archivo que se manda al profesorado, que acababa viendo —y pudiendo asignar horario a— alumnos que ya no cursan. Ahora se descartan siempre:
  - El descarte se hace **en el propio generador del Excel**, así que da igual por dónde se pida el archivo (*Asistente de alumnos fantasma → Paso 2*, *Informes* o la *Fusión Actualización Nuevo Alumnado*): por ninguna de las tres vías puede entrar una matrícula anulada.
  - Los **horarios ya rellenados por los profesores** que se conservan de un Excel anterior se recortan a la vez que las filas, así que el pre-relleno sigue cuadrando con el alumno que le corresponde.
  - El aviso del Asistente («Excel de horarios generado con N fila(s)») **cuenta ya sin los anulados**, para que el número que se muestra sea el que hay realmente en el archivo.
  - Nota: si un alumno anulado tenía clases ya rellenadas por el profesorado, esas clases desaparecen del Excel y **no** se listan en el aviso de «clases guardadas que no han entrado». Es intencionado: para un alumno que ya no cursa no hay nada que corregir.

---

## [1.11.0] - 2026-09-04

### Cambiado

- **La Práctica Grupal de Enseñanza Elemental se agrupa por bloques de curso y por especialidad** (pestaña *Horarios → Listados por asignatura → Grupos*). Esta asignatura reutiliza las mismas denominaciones de grupo («A», «B», «EE3A»…) en cursos y especialidades distintos, y todas esas clases —con su propio profesorado, aula y horario— acababan mezcladas en una sola tabla. Ahora:
  - Se parte en dos secciones con encabezado propio, **«PRÁCTICA GRUPAL — 1.º y 2.º»** y **«PRÁCTICA GRUPAL — 3.º y 4.º»**, que aparecen también en el índice del documento. Cada alumno cae en la de su curso.
  - Dentro de cada sección, **dos especialidades con la misma denominación de grupo van en tablas separadas**.
  - Las tablas de cada sección salen **ordenadas alfabéticamente por grupo**.
  - La especialidad se muestra en la cabecera de la tabla («Grupo A, Especialidad: Violín, Aula: …, Profesor: …») y en la etiqueta vertical («EE3, Gr: EE3A, Esp: Guitarra, Aula: …»), para distinguir de un vistazo dos tablas que comparten grupo.

  El resto de asignaturas mantiene la agrupación de siempre. Con los datos del curso 26/27, la Práctica Grupal pasa de 23 a 42 tablas sin ganar ni perder ni una fila, y el chequeo de integridad del documento sigue al 100 %.

---

## [1.10.0] - 2026-09-04

### Añadido

- **Filtros de curso y especialidad en los listados por asignatura**: el documento generado (*HORARIOS DEL ALUMNADO*, versiones **Alumnado** y **Profesorado**) incorpora dos desplegables junto al buscador, **Todos los cursos** (1.º Elemental a 6.º Profesional) y **Todas las especialidades**. Se combinan entre sí, con el buscador y con el índice de asignaturas, y filtran en vivo sin volver a generar el documento. Hasta ahora solo los tenía la versión de profesorado.
- **Estado «Finales» del documento de Grupos**: el desplegable *Estado* de «Configurar documento» añade una tercera opción. Cada una pone su propio título en la cabecera: *Provisionales* → «HORARIOS PROVISIONALES ALUMNADO GRUPOS GRANDES Y COLECTIVAS.», *Definitivos* → «HORARIOS DEFINITIVOS ALUMNADO GRUPOS GRANDES Y COLECTIVAS.» y *Finales* → «HORARIOS DEL ALUMNADO». Con «Finales» el PDF se guarda como *Horarios del alumnado Curso XX-XX*.

### Cambiado

- **El índice de asignaturas se ajusta al filtro**: al filtrar por curso o especialidad —o al buscar por nombre— desaparecen del índice las asignaturas que se quedan sin alumnado, y la burbuja de cada una pasa a contar solo los que cumplen el filtro. Si la asignatura que tenías seleccionada se queda vacía, se deselecciona sola para no dejar el listado en blanco.
- **Los listados abren completamente desplegados**: asignatura → curso → grupo con sus tablas ya visibles, en las dos versiones. El botón de capas arranca contrayendo, y al cambiar los niveles de agrupación el listado sigue desplegado salvo que lo hayas contraído a mano.
- **«Agrupar» y el contador de registros suben a la línea de la versión** («Versión alumnado · N alumnos»), alineados a la derecha; en ventanas estrechas bajan a la línea siguiente. Al imprimir, esa línea vuelve a ser solo el texto centrado.
- **Columnas alineadas entre todas las tablas del listado**: los grupos con nombres largos ya no desplazaban su columna de *Especialidad* respecto a los demás. Las columnas pasan a tener ancho fijo —también *Email* y *Teléfono* en la versión de profesorado—, así que la rejilla es la misma en todo el documento.

---

## [1.9.2] - 2026-09-03

### Corregido

- **Los grupos de Coro de 5.º y 6.º no se veían**: en la pestaña *Grupos*, los alumnos de Coro de 5.º y 6.º de Enseñanzas Profesionales existían en los datos pero quedaban camuflados dentro de la tabla del Coro de 1.º y 2.º, porque el documento agrupa por asignatura y grupo y todos compartían el nombre «Coro» y el grupo «A». No tenían ni sección ni cabecera propias, así que parecía que no estuvieran.

### Cambiado

- **El Coro de 5.º y 6.º se identifica como «Coro (Perfil)»**: en Profesional es una asignatura de **Perfil**, distinta del Coro de 1.º y 2.º, y ahora se trata como tal en las tres pestañas —*Alumnado*, *Profesorado* y *Grupos*— y en los documentos que se envían por email:
  - Tiene su **propia sección**, con sus grupos, su cabecera y su entrada en el índice.
  - Aparece como **casilla independiente** en el selector de asignaturas (tanto en «Configurar documento» de Grupos como en «Imprimir» / «Generar HTML» de los listados), así que se puede incluir o excluir sin tocar el Coro de 1.º y 2.º.
  - Manda el curso **de la asignatura**, no el del alumno: quien arrastra pendiente el Coro de 2.º sigue contando como Coro normal, y quien arrastra el de 5.º cuenta como Perfil.
  - Las configuraciones ya guardadas siguen funcionando: si tenías «Coro» marcado, el Coro de Perfil se incluye igualmente hasta que decidas otra cosa.
- **Título del documento de listados**: «Listados por asignatura» pasa a ser **«HORARIOS DEL ALUMNADO»** (y «HORARIOS DEL ALUMNADO — Profesorado» en la versión de profesorado). Cambia la cabecera del documento, el título de la pestaña del navegador al abrir el HTML exportado y el nombre del archivo generado.

---

## [1.9.1] - 2026-09-02

### Corregido

- **Añadir asignaturas de cursos anteriores (pendientes)**: al añadir una asignatura a un alumno —tanto en las fichas de nube (*Pnte. Tramitación*, *P. Validación*, *Tramitado*) como en *Local*— fallaban tres cosas que impedían registrar bien las asignaturas que se arrastran de un curso inferior:
  - **Repetidores de EP6/EE4**: el desplegable se recortaba solo a las asignaturas de su propio curso, así que no se les podía añadir ninguna pendiente de un curso anterior. Ahora se ofrecen todos los cursos hasta el suyo, y las pendientes de cursos inferiores se ven en su ficha junto a las que repiten (antes, aunque se metieran, desaparecían de la lista).
  - **El «(Nº)» se perdía al guardar**: en la ficha de nube y en la ventana de edición de Local, elegir «Lenguaje Musical (1º)» guardaba **«Lenguaje Musical»**, sin el curso entre paréntesis. La asignatura quedaba registrada como si fuera del curso actual y dejaba de reconocerse como arrastrada en el «Listado Grupos» y en los Excel de horarios. Ahora el sufijo se conserva en los cuatro sitios donde se añaden asignaturas.
  - **No se veía que hubiera cursos anteriores**: el desplegable ponía primero todas las del curso actual y las de cursos anteriores quedaban debajo sin separación, así que parecía que solo hubiera las del curso en cuestión. Ahora la lista sale **agrupada por curso** con cabeceras visibles: «Curso actual (5º)», «Curso 4º — pendientes», «Curso 3º — pendientes»…

---

## [1.9.0] - 2026-09-01

### Añadido

- **Sustituir profesorado (Alumnado Fantasma → Profesorado)**: nueva opción para el relevo de profesores de principio de curso. Se indica **quién sale y quién entra** (varias sustituciones a la vez) y la app cambia el nombre en **las dos partes que hasta ahora había que tocar por separado**:
  - las **clases ya guardadas** del curso activo, de modo que el siguiente Excel de horarios se genera ya con el profesor nuevo en las clases del antiguo;
  - la **lista del desplegable** «Profesor», donde el que sale desaparece y el que entra se añade.
  - Antes de aplicar muestra **a cuántas clases afecta** cada profesor, avisa si quien entra ya tenía clases propias (posibles solapes) y rechaza los casos ambiguos (sustituciones encadenadas o repetidas). La operación queda registrada en el **historial de horarios**, así que se puede deshacer restaurándola.
- **Documentación**: la guía **«¿Cómo funciona?»** de Alumnado Fantasma incorpora una sección propia («Cambios de profesorado: sustituir unos por otros») con los pasos, los avisos y el porqué; `docs/alumnos-temporales.md` añade el apartado técnico completo de gestión del profesorado (dónde se guarda cada cosa, invariantes y archivos implicados).

### Corregido

- **Mensajes que remitían a una opción inexistente**: varios avisos de «No se ha cargado la lista de profesores» mandaban a «Cargar profesores (CSV)… del menú de acciones» de Informes, opción que ya no existe. Ahora indican la ruta real: **Alumnado Fantasma → Profesorado → «Cargar profesorado»**.

---

> **Nota sobre los números duplicados.** Hasta el 7 de septiembre de 2026 el proyecto tuvo dos líneas de
> trabajo en paralelo que no se habían fusionado: una de **horarios** (entradas de septiembre) y otra de
> **Local ↔ Dataverse** (entradas de julio). Cada una numeró sus versiones por su cuenta, así que **1.9.0,
> 1.9.1 y 1.10.0 aparecen dos veces** con contenidos distintos. Se conservan tal cual, ordenadas por fecha,
> porque así se publicaron; la numeración vuelve a ser única a partir de 1.11.0.

---

## [1.10.0] - 2026-07-14

### Añadido

- **«Probar conexión» comprueba todos los Flows**: antes solo llamaba a `AdminListarSolicitudes`, así que un "Conexión OK" no decía nada del resto. Ahora lanza los Flows en paralelo y devuelve una lista con el estado de cada uno: *Clave correcta*, *Clave rechazada (401)*, *Sin URL*, *No se pudo comprobar* o *No se sondea*.
  - **Cómo se comprueban los de escritura sin tocar datos**: el control de acceso de un Flow es su primera acción (Condition sobre `x-api-key`), y responde 401 cuando no cuadra. Por tanto, **cualquier respuesta que no sea 401 demuestra que la clave pasó**. A esos Flows se les manda un identificador que no existe (todo ceros): entran, intentan trabajar sobre nada y fallan con 502. Ese fallo es el resultado esperado y no modifica ningún dato.
  - **Cuatro Flows quedan fuera a propósito** (`AdminCrearAmpliacion`, `AdminBorrarCurso`, `AdminEnviarEmailAmpliacion`, `AdminEnviarEmailHorario`): su acción destructiva es la primera que ejecutan en cuanto la clave pasa, así que sondearlos crearía filas o enviaría correos de verdad. Aparecen en la lista marcados como *No se sondea*, con el motivo.
  - Nuevo módulo [`src/api/diagnostico.ts`](src/api/diagnostico.ts) y test de regresión de la pantalla de resultados.

---

## [1.9.1] - 2026-07-14

### Corregido

- **Pantalla en blanco al reiniciar tras restaurar una copia de seguridad**: en los builds **portable**, el `.exe` es un envoltorio que descomprime la app en una carpeta temporal y **la borra al salir**. `app.relaunch()` relanzaba `process.execPath`, es decir el ejecutable de esa carpeta condenada: la nueva ventana abría cuando los recursos ya habían sido borrados. Ahora, si existe `PORTABLE_EXECUTABLE_FILE` (que electron-builder rellena con la ruta del `.exe` original), se relanza **ese** con unos segundos de margen para que el envoltorio anterior termine de limpiar antes de volver a descomprimir sobre la misma carpeta. Fuera del portable se mantiene el `app.relaunch()` de siempre.

---

## [1.9.0] - 2026-07-14

### Añadido

- **Subida en modo espejo (Local → Dataverse)**: al pulsar *Subir a la nube*, Local pasa a ser la única fuente de verdad. La app envía la **lista completa** de asignaturas tal como están en la ficha y el Flow **AdminSubirMatriculaEditada** reconcilia contra lo que hay realmente en Dataverse: borra las filas que no vienen en la lista, actualiza las que traen `rowId` y crea las que no lo traen. La subida es idempotente: repetirla no cambia el resultado.
- **Campos que antes no viajaban a la nube**: `docFaltante`, `anulacion`, `ampliacion` y `ampliada` se envían al subir y se leen al descargar. Requiere tres columnas nuevas en Dataverse: `cr955_anulacion`, `cr955_ampliacion` y `cr955_ampliada` (Sí/No).
- **Aviso de matrícula sin asignaturas**: si la ficha local no tiene ninguna asignatura, se pide confirmación antes de subir, porque el espejo vaciaría también las de la nube.

### Corregido

- **Asignaturas duplicadas en Dataverse**: una asignatura añadida en Local conservaba `rowId: null` incluso después de subirse, así que cada nueva subida de esa matrícula la volvía a enviar como nueva y el Flow creaba otra fila (se llegaron a ver 5 copias de la misma asignatura). Ahora, tras subir con éxito, la app **relee las asignaturas de Dataverse y guarda su `rowId` real**; las recién creadas se reconocen por nombre para conservar su horario y su código.

### Eliminado

- **Rastreo `_asignaturasEliminadas`** (introducido en 1.8.1): el espejo lo hace innecesario. Lo que no está en Local se borra de la nube porque no viene en la lista, no porque se lleve la cuenta de los borrados.

---

## [1.8.1] - 2026-07-10

### Añadido

- **Eliminación de asignaturas mal matriculadas (Local)**: cuando se borra una asignatura en la ficha de una matrícula local, el `rowId` se registra en `_asignaturasEliminadas` para ser propagado a Dataverse al *Subir a la nube*. El Flow **AdminSubirMatriculaEditada** ahora recibe la lista y ejecuta un bucle de eliminación en `cr955_matriculaasignaturas`, garantizando que las asignaturas borradas localmente también desaparecen de la nube.

### Cambiado

- **Tipo `SubirMatriculaInput`**: ampliado con nuevo campo `asignaturasEliminadas: string[]` para transmitir los `rowId` de asignaturas que ya no deben estar en Dataverse.
- **Tipo `MatriculaLocal`**: nueva propiedad interna `_asignaturasEliminadas?: string[]` que persiste entre sesiones el registro de eliminaciones pendientes de subida.

---

## [1.8.0] - 2026-07-10

### Añadido

- **Alarma visual de choque de horario por alumno (Excel de horarios)**: cuando dos clases del **mismo alumno** se solapan en día y hora, sus celdas se resaltan en **amarillo flúor con texto rojo y negrita**. La detección ocurre **mientras el profesorado rellena el Excel**, sin macros ni pasos adicionales: son reglas de formato condicional del propio archivo.
  - Se apoya en columnas auxiliares ocultas (clave de alumno y horas convertidas a número) que el usuario no ve.
  - La cabecera de «Día 1» lleva una nota explicando qué significa el color.
  - El Excel generado contiene solo la hoja «Horarios» (más la hoja oculta con las listas de los desplegables).

## [1.7.0] - 2026-07-06

### Añadido

- **Comprobar cobertura de envíos (Horarios individuales)**: nuevo botón que abre un informe que cruza **todas las matrículas reales** con el registro de envíos, para saber a quién le falta su horario. Clasifica a cada alumno en:
  - **Recibido** (ya se le envió, con la fecha), **Pendiente** (tiene horario y email, sin enviar), **Sin email** (no se le puede enviar), **No en carga** (matriculado en asignaturas de esta remesa pero no aparece en los horarios: errata de nombre o matrícula posterior) y **Fuera de remesa** (solo cursa asignaturas que no se envían en esta remesa; es normal que no tenga horario y no cuenta como pendiente).
  - Incluye recuento por categorías (que además filtran la lista), explicación aclaratoria al situar el cursor sobre cada tarjeta y botón para **copiar el informe**.
- **Filtro «2Espec» (Local y Horarios individuales)**: muestra solo los alumnos con el mismo nombre matriculados en **dos instrumentos** (dos especialidades).
- **Constancia de la configuración de cada remesa en el historial**: al guardar una campaña de envío se registra también **con qué se lanzó** (mensaje, formato, asignaturas informadas y adjuntos marcados), para dejar constancia exacta de qué se envió, además de a quién.

### Corregido

- **Curso y especialidad cruzados en alumnos con dos especialidades (Horarios individuales)**: un alumno con dos instrumentos tiene dos matrículas y, por tanto, dos horarios. Al completar los datos con los de las Matrículas Locales, ambos horarios recibían por error el curso y la especialidad de una sola de las matrículas (la última leída). Ahora cada horario toma el curso y la especialidad de **su** matrícula correspondiente, de modo que cada uno muestra los datos correctos.
- **«Instrumento Complementario» definía por error el Tutor/a**: al determinar el Tutor/a que aparece en el correo de horarios, se tomaba cualquier asignatura que contuviera la palabra «instrumento», incluido «Instrumento Complementario». Ahora solo la asignatura de **Instrumento** propiamente dicha define al Tutor/a.

---

## [1.6.1] - 2026-07-05

### Añadido

- **Alumnado con asignatura pendiente en el «Listado Grupos» (renombrado a «Grupos»)**: la pestaña *Listados por asignatura → Grupos* incorpora una opción en su ventana de configuración para tratar a los alumnos que arrastran una asignatura de un curso inferior (aquellos cuyo nombre de asignatura acaba en «(5º)», «(4º)»…):
  - **Separar** (por defecto): quedan en su propio curso, agrupados por Asignatura-Curso, como hasta ahora.
  - **Integrar**: se colocan en el grupo del curso de la asignatura (donde realmente asisten a clase), en orden alfabético y con «(Pte.)» tras el nombre.
  - La opción se guarda y se aplica igual en la vista previa, en el PDF que se imprime/guarda y en el PDF adjunto de los correos (envío individual y campañas), de modo que todos coinciden por construcción.

### Corregido

- **Curso duplicado en la etiqueta lateral del «Listado Grupos»**: la caja girada de cada grupo mostraba el curso repetido (p. ej. «EE4, Gr: EE4EE4B, Aula: A13») cuando el código de grupo ya incluía el curso. Ahora se muestra correctamente «EE4, Gr: EE4B, Aula: A13».

---

## [1.6.0] - 2026-07-05

### Añadido

- **Documentos comunes en el correo de horarios**: en las ventanas de envío de horarios (envío masivo desde **Horarios** y envío individual desde **Local**) se pueden adjuntar dos listados generales del centro, iguales para todos los destinatarios de la remesa:
  - **Listado de grupos (PDF)**: el documento de "Horarios grupales" con toda su configuración guardada en *Listado por asignaturas → Listado Grupos* (portada, estado, fecha y asignaturas incluidas). Es idéntico para todos, sin diferenciar por lo que reciba cada alumno.
  - **Listado de alumnado (HTML interactivo)**: el listado por asignaturas versión alumnado, el mismo para todos, filtrado por las **asignaturas elegidas en la propia ventana de envío**.
  - Ambos vienen desmarcados por defecto y se generan una sola vez por remesa. La vista previa de *Listado Grupos* y el PDF adjunto usan exactamente el mismo criterio de asignaturas, de modo que coinciden por construcción.

### Cambiado

- **Adjuntos del correo de horarios como lista dinámica**: el envío manda ahora un único array `adjuntos` con SOLO los documentos activados (PDF del horario, HTML interactivo, solicitud de cambio de grupo, listados comunes y documento personalizado), en lugar de huecos fijos. Evita los "adjuntos fantasma" vacíos y permite añadir nuevos documentos sin tocar el Flow de Power Automate.

---

## [1.5.3] - 2026-07-02

### Corregido

- **Campos de texto/búsqueda que dejaban de responder al clic**: al cerrar una ventana secundaria (corrección de horarios, envío individual, envío de campaña, visor de PDF), la ventana principal recuperaba el foco de teclado pero Chromium no siempre reactivaba el foco del campo bajo el cursor, por lo que a veces no se podía escribir ni pulsar en un buscador o formulario hasta hacer clic en otro sitio. Ahora se reactiva el foco de la ventana principal explícitamente al cerrarse cada ventana secundaria.
- **PDF de horario a dos hojas**: el PDF de horario individual (formatos "Notas adhesivas" y "Clásico") podía salir en dos hojas A4 apaisadas en vez de una, porque el alto de cada fila de la cuadrícula era fijo independientemente del número de horas del alumno. Ahora, al exportar a PDF, el alto de fila se calcula para que la parrilla completa quepa siempre en una sola hoja.
- **Texto de las asignaturas cortado en las notas**: en clases de media hora (nota partida en dos) o con nombres de asignatura largos, el texto podía quedar cortado por arriba/abajo o por los lados. Se ha mejorado el ajuste automático de la letra (oculta la hora si hace falta sitio, permite partir palabras largas) y se ha corregido la geometría de las notas partidas para que no se aplasten al reducir el alto de fila.
- **Generación del PDF**: ahora se espera a que las fuentes y el ajuste de texto terminen antes de capturar el PDF, evitando que se generara con el tamaño de letra por defecto (más grande) en vez del ya ajustado.

---

## [1.5.2] - 2026-07-02

### Corregido

- **Campos de texto/búsqueda que dejaban de responder al clic**: al cerrar una ventana secundaria (corrección de horarios, envío individual, envío de campaña, visor de PDF), la ventana principal recuperaba el foco de teclado pero Chromium no siempre reactivaba el foco del campo bajo el cursor, por lo que a veces no se podía escribir ni pulsar en un buscador o formulario hasta hacer clic en otro sitio. Ahora se reactiva el foco de la ventana principal explícitamente al cerrarse cada ventana secundaria.

---

## [1.5.1] - 2026-07-01

### Corregido

- **PDF de horario a dos hojas**: el PDF de horario individual (formatos "Notas adhesivas" y "Clásico") podía salir en dos hojas A4 apaisadas en vez de una, porque el alto de cada fila de la cuadrícula era fijo independientemente del número de horas del alumno. Ahora, al exportar a PDF, el alto de fila se calcula para que la parrilla completa quepa siempre en una sola hoja.
- **Texto de las asignaturas cortado en las notas**: en clases de media hora (nota partida en dos) o con nombres de asignatura largos, el texto podía quedar cortado por arriba/abajo o por los lados. Se ha mejorado el ajuste automático de la letra (oculta la hora si hace falta sitio, permite partir palabras largas) y se ha corregido la geometría de las notas partidas para que no se aplasten al reducir el alto de fila.
- **Generación del PDF**: ahora se espera a que las fuentes y el ajuste de texto terminen antes de capturar el PDF, evitando que se generara con el tamaño de letra por defecto (más grande) en vez del ya ajustado.

---

## [1.5.0] - 2026-06-30

### Añadido

- **Nuevo formato de horario "Notas adhesivas"**: el horario individual puede mostrarse con un diseño tipo tablón de corcho — título a rotulador **"HORARIO SEMANAL (Curso escolar 26/27)"** (el curso se actualiza solo cada año), cuadrícula con bordes gruesos y cada clase como una nota de color con efecto de papel pegado y cinta adhesiva. Tipografías Permanent Marker + Caveat.
- **Elección de formato (Notas adhesivas / Clásico)**: se puede elegir entre los dos diseños tanto en la **vista previa en pantalla** (conmutador en la barra superior, se recuerda entre sesiones) como en el **envío por email** (selector en las ventanas de envío individual y de campaña). El formato por defecto es "Notas adhesivas".
- **Fuentes incrustadas**: las tipografías del nuevo formato viajan dentro del PDF y del HTML, de modo que el alumno ve la letra correcta aunque abra el horario sin conexión a internet.

### Cambiado

- **Lógica de parrilla compartida**: la colocación de clases en la cuadrícula (medias horas, clases de varias horas, huecos "sin clases") se ha extraído a un módulo común que usan los dos formatos, evitando duplicar código.

---

## [1.4.0] - 2026-06-29

### Añadido

- **Ventanas nativas de envío de horarios**: el envío de horarios sale ahora en ventanas flotantes propias del sistema (independientes de la ventana principal), tanto para el **envío individual** desde la ficha de Local (`DialogoEnviarHorario`) como para el **envío masivo / campaña** desde Horarios Individuales (`DialogoEnviarCampanya`). Permiten trabajar sin bloquear la pantalla principal.
- **Adjuntos configurables en el envío**: al enviar un horario se puede elegir qué adjuntar — **PDF**, **HTML interactivo**, el **formulario de solicitud de cambio de grupo** (incluido ahora dentro de la app) y un **archivo personalizado del PC**. También se pueden **seleccionar las asignaturas** a incluir en el horario enviado.
- **Formulario de cambio de grupo embebido**: `SolicitudCambioGrupo.pdf` viaja con la aplicación (recurso interno), de modo que el formulario se adjunta directamente al correo en lugar de enlazar a una web externa.
- **ID compuesto para filas del Excel de horarios** (`nOrden_asciiSum`): cada fila lleva un identificador estable que combina su número de orden con una suma de control, propagado por todo el flujo de Horarios (renombrado a `idAlumnoAsignatura`). Los alumnos fantasma usan números de orden ≥ 900 para distinguirse.

### Cambiado

- **Validación de horarios con ventana del sistema**: la comprobación de valores fuera de lista al cargar el Excel de horarios se muestra en una ventana nativa, con **corrección masiva** de un valor repetido en todas sus apariciones.
- **Texto por defecto del correo de horarios**: ahora indica que el formulario se adjunta al propio correo (antes remitía a un enlace de la web del Conservatorio).

---

## [1.3.1] - 2026-06-21

### Cambiado

- **Asistente de Alumnado Fantasma rediseñado**: reducido de 8 pasos a 3 pasos más focalizados. El ciclo es ahora más fluido: crear temporales, generar Excel (que ejecuta la sustitución + fusión automáticamente), cargar el Excel relleno. Se eliminan pasos manuales de ejecución, fusión, limpieza y envío.
- **Rango de fechas para selector en Local**: en el paso 1, las fechas fijas pasan a ser un **rango desde/hasta** que controla cuándo aparece el selector «Sustituye al alumno fantasma» en Local (Datos Personales). El selector solo aparece entre esas fechas; ambas editables dinámicamente. Fuera del rango, el selector se oculta.
- **Nombre editable por carga en Historial de Horarios**: cada carga de Excel del paso 3 permite establecer un nombre descriptivo (ej. "1ª ronda Piano") al cargar. El nombre es editable después con un lápiz ✏️ en el historial, tanto en el asistente como en Horarios → Historial de Horarios.
- **Historial de Horarios compacto**: las tarjetas del historial se rediseñan en 2 líneas máximo: línea 1 = nombre (título) + botón editar + etiquetas (ACTUAL/ABIERTO); línea 2 = fecha/hora · acción · archivo · cambios.
- **Eliminación de auto-ejecución al arrancar**: se elimina el hook `useSustitucionProgramada` que ejecutaba sustituciones programadas al iniciar la app. La sustitución ahora se ejecuta únicamente al generar el Excel en el paso 2.
- **Guía y docs actualizados** al flujo de 3 pasos.

---

## [1.3.0] - 2026-06-19

### Añadido

- **Copia de seguridad completa (guardar)**: nueva opción **«Guardar copia de seguridad»** en el menú de ajustes (engranaje) que empaqueta en un solo archivo (`.gmbackup`) toda la información local. Un selector permite incluir **todo o por partes**: matrículas (por curso, con o sin PDF), horarios cooperativos (por curso, con o sin histórico), profesorado, campañas, presets de informes, alumnos temporales y preferencias. Las credenciales y URLs de conexión nunca se incluyen.
- **Restaurar copia de seguridad (abrir)**: opción **«Abrir copia de seguridad»** en el menú de ajustes que lee un archivo `.gmbackup`, muestra qué contiene y permite restaurar **todo o por partes**, eligiendo entre **Reemplazar** (sustituye, guardando antes un respaldo automático del estado actual) o **Fusionar** (añade lo que falte sin borrar). Tras restaurar, ofrece reiniciar la app.
- **Barra de progreso** al guardar y al restaurar copias, útil cuando incluyen muchos PDF.

---

## [1.2.3] - 2026-06-18

### Cambiado

- **Navegación con flechas ←/→**: la secuencia ahora incluye la pestaña **Alumnado Fantasma** al final, además de seguir accesible desde el menú de Configuración.

---

## [1.2.2] - 2026-06-14

### Añadido

- **Impresión directa con opciones**: nuevo panel de impresión rápida (`QuickPrintBar`) en el detalle de solicitud — permite elegir impresora, rango de páginas, doble cara y número de copias sin abrir el diálogo del sistema.
- **IPC de impresión** (`pdf:getImpresoras`, `pdf:printConOpciones`): el proceso principal expone la lista de impresoras instaladas y ejecuta la impresión silenciosa con todas las opciones desde el renderer.
- **Modal "Ayuda y atajos de teclado"** (`AyudaModal`): accesible desde el menú de ajustes, muestra los atajos de navegación, PDF y accesos rápidos de la app.

### Corregido

- Ctrl+← / Ctrl+→ ya no activan el cambio de pestaña al usarse dentro de un visor de PDF (conflicto con atajos del navegador/PDF).

---

## [1.2.0] - 2026-06-12

### Añadido

- **Asistente de Temporales** (8 pasos, 3 bloques): wizard secuencial completo para guiar todo el proceso de alumnos temporales, con columna lateral de progreso, ciclo de rondas y persistencia por curso.
  - Paso 1: alta manual e importación Excel/CSV de temporales.
  - Paso 2: generación del Excel de horarios para profesores.
  - Paso 3: confirmación manual de recepción del Excel relleno.
  - Paso 4: vinculación temporal ↔ matrícula real (bidireccional con LocalDetail).
  - Paso 5: ejecución del plan de sustituciones con fecha programada.
  - Paso 6: generación del Excel fusionado.
  - Paso 7: eliminación de temporales y control de rondas (nueva ronda si quedan PDTE).
  - Paso 8: envío de horarios individuales por email + registro de campaña.
- **Franja «proceso a medias»** en la pestaña Temporales: avisa del paso y ronda actuales con botón «Retomar asistente».
- **Versión visible en la UI**: número de versión en la cabecera de MainScreen y en la pantalla de arranque (LaunchGate), inyectado automáticamente desde `package.json`.

---

## [1.1.0] - 2026-06-12

Punto de partida del control de versiones. Estado actual de la app, que ya incluye
entre otras cosas:

- Sistema completo de alumnos temporales (PDTE) e importación Excel/CSV.
- Asistente secuencial de Temporales (fase 1: estado persistente).
- Modo Solo Lectura, matrículas locales y "Subir a la Nube".
- Generación de PDF e informes por asignatura.
