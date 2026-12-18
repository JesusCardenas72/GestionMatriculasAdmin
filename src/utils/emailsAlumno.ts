import { formatoEuros, type ConceptoSegundoPlazo } from "./recordatorioFraccionado";
import type { TasaCompleta } from "./ampliacionUtils";
import { etiquetaReduccion, mencionaFamiliaNumerosa, type EleccionReduccion, type EscenarioTasa } from "./tasaBecaRechazada";
import { ICONO_CORREO_POR_DEFECTO, temaCorreo } from "./temasCorreo";

/**
 * Plantillas de los correos al alumno del menú «e-Mail's» de la pestaña Local:
 * el correo genérico (texto libre) y el recordatorio del 2.º plazo de la tasa.
 * Ambos se pueden contestar: el Flow añade «(Secretaría)» al asunto y así las
 * respuestas llegan filtradas a Secretaría.
 */

function esc(s: string | null | undefined): string {
  return (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Texto escrito a mano → párrafos HTML (línea en blanco = párrafo nuevo). */
export function textoAParrafos(texto: string, color = "#334155"): string {
  return texto
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;color:${color};line-height:1.75;">${esc(p).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
}

interface Tema {
  oscuro: string;
  medio: string;
  claro: string;
  fondo: string;
  borde: string;
  textoCabecera: string;
}

const TEMA_PAGO: Tema = {
  oscuro: "#78350f", medio: "#b45309", claro: "#f59e0b",
  fondo: "#fffbeb", borde: "#fde68a", textoCabecera: "#fef3c7",
};

function fichaAlumno(t: Tema, nombre: string, ensenanza: string): string {
  return `
    <tr>
      <td style="padding:24px 40px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
          style="background:${t.fondo};border:1.5px solid ${t.borde};border-radius:12px;">
          <tr>
            <td style="padding:18px 24px;">
              <span style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;">Alumno/a</span><br>
              <span style="font-size:17px;color:${t.oscuro};font-weight:800;margin-top:4px;display:block;">${esc(nombre)}</span>
              ${ensenanza ? `<span style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;display:block;margin-top:12px;">Enseñanza · Especialidad</span>
              <span style="font-size:15px;color:${t.medio};font-weight:700;margin-top:4px;display:block;">${ensenanza}</span>` : ""}
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

function marco(p: {
  tema: Tema;
  titulo: string;
  icono: string;
  encabezado: string;
  subtitulo: string;
  cuerpo: string;
  pie: string;
}): string {
  const t = p.tema;
  const hoy = new Date().toLocaleDateString("es-ES", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${esc(p.titulo)}</title>
</head>
<body style="margin:0;padding:0;background:${t.fondo};font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${t.fondo};">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0"
    style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 40px rgba(15,23,42,0.10);">
    <tr>
      <td style="background:linear-gradient(135deg,${t.oscuro} 0%,${t.medio} 55%,${t.claro} 100%);padding:44px 40px 38px;text-align:center;">
        <div style="display:inline-block;width:72px;height:72px;background:rgba(255,255,255,0.18);border-radius:50%;margin-bottom:18px;line-height:72px;text-align:center;">
          <span style="font-size:36px;line-height:72px;display:inline-block;">${p.icono}</span>
        </div>
        <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;letter-spacing:-0.4px;">${esc(p.encabezado)}</h1>
        ${p.subtitulo ? `<p style="margin:8px 0 0;color:${t.textoCabecera};font-size:15px;font-weight:600;">${esc(p.subtitulo)}</p>` : ""}
        <p style="margin:8px 0 0;color:${t.textoCabecera};font-size:13px;opacity:0.85;">${esc(hoy)}</p>
      </td>
    </tr>
${p.cuerpo}
    <tr>
      <td style="padding:28px 40px 28px;text-align:center;">
        <div style="width:56px;height:3px;background:${t.claro};margin:0 auto 22px;border-radius:2px;"></div>
        <p style="margin:0;font-size:14px;color:#64748b;line-height:1.75;">
          Para cualquier duda puede contactar con la Secretaría del Centro:
        </p>
        <p style="margin:12px 0 0;font-size:14px;color:#64748b;">
          📞 <strong style="color:#374151;">926 27 41 54</strong> &nbsp;|&nbsp;
          ✉️ <a href="mailto:13004341.cpm@educastillalamancha.es" style="color:${t.medio};font-weight:600;">13004341.cpm@educastillalamancha.es</a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 40px;background:${t.fondo};border-top:1px solid ${t.borde};text-align:center;">
        <div style="display:inline-block;padding:5px 18px;background:${t.borde};border-radius:20px;margin-bottom:12px;">
          <span style="font-size:12px;color:${t.oscuro};font-weight:800;letter-spacing:0.5px;">Secretaría · CPM Marcos Redondo · Ciudad Real</span>
        </div>
        <p style="margin:0;font-size:11px;color:${t.medio};line-height:1.6;">${p.pie}</p>
      </td>
    </tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

function textoEnsenanza(ensenanzaCurso: string, especialidad: string | null): string {
  return `${esc(ensenanzaCurso)}${especialidad ? " &nbsp;·&nbsp; " + esc(especialidad) : ""}`;
}

/** Correo genérico: saludo, el texto que escriba Secretaría y la firma. */
export function buildCorreoGenericoHtml(p: {
  nombre: string;
  apellidos: string;
  ensenanzaCurso: string;
  especialidad: string | null;
  titulo: string;
  mensaje: string;
  /** Mostrar la ficha con el alumno y su enseñanza. */
  conFicha: boolean;
  /** Id de uno de los 10 colores de `TEMAS_CORREO` (por defecto, azul). */
  tema?: string;
  /** Emoji de la cabecera (por defecto ✉️). */
  icono?: string;
}): string {
  const tema = temaCorreo(p.tema);
  const nombre = `${p.nombre} ${p.apellidos}`.trim();
  const mensaje = p.mensaje.trim()
    ? textoAParrafos(p.mensaje)
    : `<p style="margin:0 0 14px;font-size:15px;color:#94a3b8;font-style:italic;">(Escriba aquí el mensaje)</p>`;
  const cuerpo = `
    <tr>
      <td style="padding:34px 40px 0;">
        <p style="margin:0 0 16px;font-size:18px;color:#0f172a;font-weight:700;">Estimado/a ${esc(nombre)}:</p>
        ${mensaje}
        <p style="margin:6px 0 0;font-size:15px;color:#334155;line-height:1.75;">Un cordial saludo,<br><strong style="color:${tema.oscuro};">Secretaría del CPM Marcos Redondo</strong></p>
      </td>
    </tr>
${p.conFicha ? fichaAlumno(tema, nombre, textoEnsenanza(p.ensenanzaCurso, p.especialidad)) : ""}`;
  return marco({
    tema,
    titulo: p.titulo || "Comunicación de Secretaría",
    icono: esc(p.icono?.trim() || ICONO_CORREO_POR_DEFECTO),
    encabezado: p.titulo.trim() || "Comunicación de Secretaría",
    subtitulo: "Conservatorio Profesional de Música Marcos Redondo",
    cuerpo,
    pie: "Si necesita contestar, puede responder directamente a este correo.",
  });
}

const MODELO_046_URL =
  "https://modelos-tributos.jccm.es/webgreco/modelos/jsp/cumplimentacion/GreJspModelo046_2012_P.jsp";

/** Botón al Modelo 046 y cómo rellenarlo; `totalAIngresar` completa el punto 80. */
function bloqueModelo046(t: Tema, totalAIngresar: string): string {
  return `
    <tr>
      <td style="padding:24px 40px 0;">
        <p style="margin:0 0 12px;font-size:15px;color:#334155;line-height:1.75;">
          El pago se realiza mediante el <strong style="color:${t.oscuro};">Modelo 046</strong> de la Junta de Comunidades de Castilla-La Mancha:
        </p>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
          <tr>
            <td style="background:${t.medio};border-radius:10px;">
              <a href="${MODELO_046_URL}" target="_blank" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#ffffff;text-decoration:none;text-transform:uppercase;letter-spacing:0.8px;">Ir al Modelo 046 ➜</a>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:13px;color:#334155;line-height:1.7;">
              <strong style="color:${t.oscuro};">Cómo rellenarlo:</strong>
              <ul style="margin:8px 0 0;padding-left:18px;">
                <li><strong>Consejería u Organismo Autónomo:</strong> CONSEJERÍA DE EDUCACIÓN, CULTURA Y DEPORTES.</li>
                <li><strong>Órgano Gestor:</strong> DELG. PROV. DE EDUCACIÓN, CULTURA Y DEP. CIUDAD REAL.</li>
                <li><strong>Denominación del Concepto:</strong> 2032 – PRECIO PÚBLICO DE ENSEÑANZAS DE IDIOMAS, MÚSICA, DANZA Y DISEÑO.</li>
                <li>Pulse el botón <strong>«CUMPLIMENTAR el MODELO 046»</strong>.</li>
                <li><strong>Fecha de devengo (pto. 2):</strong> el día en el que va a rellenar el modelo y a realizar el pago.</li>
                <li>En la nueva ventana, introduzca los datos del pagador <strong>(ptos. 5 al 18)</strong>.</li>
                <li><strong>Descripción (pto. 57):</strong> Enseñanzas Elementales o Profesionales de Música, especialidad y curso, y si tiene algún tipo de bonificación o exención.</li>
                <li><strong>Total a ingresar (pto. 80):</strong> ${totalAIngresar}</li>
                <li><strong>Lugar de firma (pto. D):</strong> la localidad desde la que realiza el pago.</li>
                <li><strong>Validar → Pagar (SIN CERTIFICADO ELECTRÓNICO).</strong></li>
              </ul>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

/** Cómo aportar el justificante del pago; `queAportar` añade algo tras «el justificante». */
function bloqueJustificante(t: Tema, queAportar = ""): string {
  return `
        <p style="margin:0 0 12px;font-size:15px;color:#334155;line-height:1.75;">
          Una vez realizado el pago, <strong>debe aportar el justificante</strong>${queAportar} de una de estas dos formas:
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;color:#334155;line-height:1.65;">
              📧 &nbsp;<strong style="color:${t.oscuro};">De forma telemática:</strong> respondiendo a este correo y adjuntando el justificante del pago en PDF.
            </td>
          </tr>
          <tr><td style="height:10px;"></td></tr>
          <tr>
            <td style="padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;font-size:14px;color:#334155;line-height:1.65;">
              🏫 &nbsp;<strong style="color:${t.oscuro};">De forma presencial:</strong> entregándolo en la Secretaría del Centro.
            </td>
          </tr>
        </table>`;
}

/** Recordatorio del 2.º plazo de la tasa, con el importe de cada alumno. */
export function buildRecordatorioSegundoPlazoHtml(p: {
  nombre: string;
  apellidos: string;
  curso: string;
  conceptos: ConceptoSegundoPlazo[];
  segundoPagoTotal: number;
  /** «la primera semana de diciembre de 2026». */
  plazo: string;
  /** Texto añadido por Secretaría (opcional). */
  notaAdicional?: string;
}): string {
  const t = TEMA_PAGO;
  const nombre = `${p.nombre} ${p.apellidos}`.trim();
  const filas = p.conceptos
    .map(
      (c) => `
          <tr>
            <td style="padding:12px 20px;border-top:1px solid ${t.borde};font-size:14px;color:#334155;line-height:1.5;">
              <strong style="color:${t.oscuro};">${textoEnsenanza(c.ensenanzaCurso, c.especialidad)}</strong>${c.ampliacion ? ` <span style="font-size:11px;color:${t.medio};font-weight:700;">(ampliación)</span>` : ""}<br>
              <span style="font-size:12px;color:#64748b;">Parte académica de la tasa ${formatoEuros(c.parteAcademica)} · 2.º pago (50 %)</span>
            </td>
            <td style="padding:12px 20px;border-top:1px solid ${t.borde};font-size:15px;color:${t.oscuro};font-weight:800;text-align:right;white-space:nowrap;">${formatoEuros(c.segundoPago)}</td>
          </tr>`,
    )
    .join("");

  const cuerpo = `
    <tr>
      <td style="padding:34px 40px 0;">
        <p style="margin:0 0 14px;font-size:18px;color:#0f172a;font-weight:700;">Estimado/a ${esc(nombre)}:</p>
        <p style="margin:0;font-size:15px;color:#475569;line-height:1.75;">
          Le recordamos que, al haber elegido el <strong style="color:${t.oscuro};">pago fraccionado</strong> de la tasa de
          matrícula del curso ${esc(p.curso)}, durante <strong style="color:${t.oscuro};">${esc(p.plazo)}</strong>
          debe realizar el <strong style="color:${t.oscuro};">pago del 2.º plazo</strong> (la mitad de la parte académica de la tasa).
        </p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 40px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
          style="border-radius:12px;overflow:hidden;border:1.5px solid ${t.borde};">
          <tr>
            <td colspan="2" style="background:linear-gradient(135deg,${t.medio},${t.claro});padding:12px 20px;">
              <p style="margin:0;font-size:12px;font-weight:800;color:#ffffff;text-transform:uppercase;letter-spacing:1.2px;">💶 &nbsp;Importe del 2.º plazo</p>
            </td>
          </tr>
          ${filas}
          <tr>
            <td style="padding:16px 20px;background:${t.fondo};border-top:1.5px solid ${t.borde};font-size:14px;color:${t.oscuro};font-weight:800;text-transform:uppercase;letter-spacing:0.6px;">Cantidad a pagar</td>
            <td style="padding:16px 20px;background:${t.fondo};border-top:1.5px solid ${t.borde};font-size:22px;color:${t.oscuro};font-weight:800;text-align:right;white-space:nowrap;">${formatoEuros(p.segundoPagoTotal)}</td>
          </tr>
        </table>
      </td>
    </tr>

${bloqueModelo046(t, `la cantidad a pagar indicada en este correo (${formatoEuros(p.segundoPagoTotal)}).`)}

    <tr>
      <td style="padding:24px 40px 0;">
${bloqueJustificante(t)}
        ${p.notaAdicional?.trim() ? `<div style="margin-top:18px;">${textoAParrafos(p.notaAdicional)}</div>` : ""}
        <p style="margin:18px 0 0;font-size:15px;color:#334155;line-height:1.75;">Un cordial saludo,<br><strong>Secretaría del CPM Marcos Redondo</strong></p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 40px 0;">
        <div style="border-top:1px solid #e2e8f0;padding-top:14px;font-size:11px;color:#64748b;line-height:1.6;">
          <p style="margin:0 0 6px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;">Información complementaria</p>
          <p style="margin:0 0 6px;"><strong>Normativa:</strong> Orden 68/2022, de 25 de marzo, de la Consejería de Educación, Cultura y Deportes, publicada en el DOCM el día 1 de abril de 2022 (AÑO XLI Núm. 64).</p>
          <p style="margin:0 0 6px;"><strong>art. 5.5.b)</strong> Fraccionado en dos pagos de igual cuantía: El primero, al formalizar la matrícula, y el segundo, entre los días 1 al 20 de diciembre.</p>
          <p style="margin:0 0 6px;"><strong>art. 6.3</strong> El impago parcial de los precios públicos, en caso de haber optado por el pago fraccionado, motivará que el centro requiera al interesado para que en el plazo improrrogable de diez días realice el pago íntegro a que viene obligado, advirtiéndole que el impago motivará la anulación de oficio de la matrícula y la pérdida de las cantidades abonadas. A tal efecto, el centro comunicará al interesado la anulación de la matrícula en el plazo de cinco días desde la finalización del requerimiento.</p>
          <p style="margin:0;"><strong>art. 6.4.</strong> En caso de haber cuantías pendientes de pago, la anulación o la renuncia de la matrícula, de oficio o de parte, no eximen del pago de la cuantía adeudada hasta el total de los precios públicos asociados a la matriculación, se haya optado por el pago único o fraccionado. El centro requerirá al interesado para que en el plazo de diez días realice el pago íntegro a que viene obligado, advirtiéndole que la deuda por precios públicos podrá exigirse por el procedimiento administrativo de apremio y que el alumnado con deudas pendientes de matrícula no podrá matricularse de las mismas enseñanzas en cualquier centro incluido en el ámbito de aplicación de esta orden hasta que abone la cuantía adeudada.</p>
        </div>
      </td>
    </tr>`;

  return marco({
    tema: t,
    titulo: "Recordatorio del 2.º plazo de la tasa",
    icono: "🔔",
    encabezado: "Recordatorio de pago",
    subtitulo: `2.º plazo de la tasa de matrícula · Curso ${p.curso}`,
    cuerpo,
    pie: "Puede responder a este correo para enviarnos el justificante del pago en PDF.",
  });
}

/** Fila de un cuadro de importes: concepto a la izquierda, cantidad a la derecha. */
function filaImporte(t: Tema, concepto: string, importe: string, nota = ""): string {
  return `
          <tr>
            <td style="padding:11px 20px;border-top:1px solid ${t.borde};font-size:14px;color:#334155;line-height:1.5;">
              ${concepto}${nota ? `<br><span style="font-size:12px;color:#64748b;">${nota}</span>` : ""}
            </td>
            <td style="padding:11px 20px;border-top:1px solid ${t.borde};font-size:15px;color:${t.oscuro};font-weight:700;text-align:right;white-space:nowrap;">${importe}</td>
          </tr>`;
}

/**
 * Pago de la tasa para quien solicitó beca y no se la han concedido: la
 * cuantía (desglosada si Secretaría indica la reducción, o un cuadro con todas
 * las posibilidades si no), el Modelo 046 y cómo aportar el justificante.
 */
export function buildPagoBecaRechazadaHtml(p: {
  nombre: string;
  apellidos: string;
  curso: string;
  ensenanzaCurso: string;
  especialidad: string | null;
  /** Reducción indicada por Secretaría, o null para mostrar todas. */
  eleccion: EleccionReduccion;
  /** Desglose de la tasa con la reducción elegida (si hay elección). */
  tasa: TasaCompleta | null;
  /** Las cuatro posibilidades (si no hay elección). */
  escenarios: EscenarioTasa[];
  /** «los diez días siguientes a la recepción de este correo». */
  plazo: string;
  notaAdicional?: string;
}): string {
  const t = TEMA_PAGO;
  const nombre = `${p.nombre} ${p.apellidos}`.trim();
  const conFng = mencionaFamiliaNumerosa(p.eleccion);
  const elegida = p.eleccion && p.tasa ? { r: p.eleccion, tasa: p.tasa } : null;

  const cabeceraCuadro = (texto: string) => `
          <tr>
            <td colspan="2" style="background:linear-gradient(135deg,${t.medio},${t.claro});padding:12px 20px;">
              <p style="margin:0;font-size:12px;font-weight:800;color:#ffffff;text-transform:uppercase;letter-spacing:1.2px;">💶 &nbsp;${texto}</p>
            </td>
          </tr>`;
  const filaTotal = (texto: string, importe: string) => `
          <tr>
            <td style="padding:16px 20px;background:${t.fondo};border-top:1.5px solid ${t.borde};font-size:14px;color:${t.oscuro};font-weight:800;text-transform:uppercase;letter-spacing:0.6px;">${texto}</td>
            <td style="padding:16px 20px;background:${t.fondo};border-top:1.5px solid ${t.borde};font-size:22px;color:${t.oscuro};font-weight:800;text-align:right;white-space:nowrap;">${importe}</td>
          </tr>`;

  let cuadro: string;
  if (elegida) {
    const d = elegida.tasa;
    cuadro = `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
          style="border-radius:12px;overflow:hidden;border:1.5px solid ${t.borde};">
          ${cabeceraCuadro(`Tasa de matrícula · ${esc(etiquetaReduccion(elegida.r))}`)}
          ${filaImporte(t, "Servicios generales", formatoEuros(d.serviciosGenerales))}
          ${d.aperturaExpediente > 0 ? filaImporte(t, "Apertura de expediente", formatoEuros(d.aperturaExpediente)) : ""}
          ${filaImporte(t, "Parte académica", formatoEuros(d.parteAcademica))}
          ${d.descuentoHonor > 0 ? filaImporte(t, "Matrícula de honor", "− " + formatoEuros(d.descuentoHonor)) : ""}
          ${d.descuentoFamiliaNumerosa > 0 ? filaImporte(t, "Familia numerosa general (50 %)", "− " + formatoEuros(d.descuentoFamiliaNumerosa)) : ""}
          ${filaTotal("Cantidad a pagar", formatoEuros(d.total))}
        </table>`;
  } else {
    cuadro = `
        <p style="margin:0 0 12px;font-size:15px;color:#334155;line-height:1.75;">
          La cantidad depende de si tiene derecho a alguna reducción. Busque su caso en el cuadro:
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
          style="border-radius:12px;overflow:hidden;border:1.5px solid ${t.borde};">
          ${cabeceraCuadro("Cantidad a pagar según su caso")}
          ${p.escenarios
            .map((e) =>
              filaImporte(
                t,
                `<strong style="color:${t.oscuro};">${esc(e.etiqueta)}</strong>`,
                formatoEuros(e.tasa.total),
                e.reducciones.familiaNumerosaGeneral ? "Con la documentación que acredita la familia numerosa" : "",
              ),
            )
            .join("")}
        </table>
        <p style="margin:12px 0 0;font-size:13px;color:#64748b;line-height:1.65;">
          Si tiene derecho a una <strong>exención total</strong> (familia numerosa especial, discapacidad igual o superior al 33 %, víctima de terrorismo o de violencia de género, ingreso mínimo de solidaridad…), no debe pagar la tasa: comuníquelo a la Secretaría y aporte la documentación que lo acredite.
        </p>`;
  }

  const avisoFng = conFng
    ? `
    <tr>
      <td style="padding:20px 40px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:14px 18px;background:#fef2f2;border:1.5px solid #fecaca;border-radius:10px;font-size:14px;color:#7f1d1d;line-height:1.65;">
              ⚠️ &nbsp;<strong>Familia numerosa general.</strong> Para tener derecho a la reducción del 50 % es <strong>condición imprescindible</strong> aportar, además del justificante del pago, la <strong>documentación acreditativa</strong> de esa condición (título o tarjeta de familia numerosa en vigor, resolución…). Sin ella, deberá abonar la tasa sin esta reducción.
            </td>
          </tr>
        </table>
      </td>
    </tr>`
    : "";

  const totalAIngresar = elegida
    ? `la cantidad a pagar indicada en este correo (${formatoEuros(elegida.tasa.total)}).`
    : "la cantidad que le corresponda según el cuadro de este correo.";
  const queAportar = !conFng
    ? ""
    : elegida
      ? " junto con la documentación que acredita la familia numerosa general"
      : " (y, si se aplica la reducción por familia numerosa general, la documentación que la acredita)";

  const cuerpo = `
    <tr>
      <td style="padding:34px 40px 0;">
        <p style="margin:0 0 14px;font-size:18px;color:#0f172a;font-weight:700;">Estimado/a ${esc(nombre)}:</p>
        <p style="margin:0;font-size:15px;color:#475569;line-height:1.75;">
          Le comunicamos que su <strong style="color:${t.oscuro};">solicitud de beca</strong> para el curso ${esc(p.curso)}
          <strong style="color:${t.oscuro};">no ha sido admitida</strong>. Por este motivo, debe abonar la
          <strong style="color:${t.oscuro};">tasa de matrícula</strong> en <strong style="color:${t.oscuro};">${esc(p.plazo)}</strong>.
        </p>
      </td>
    </tr>
${fichaAlumno(t, nombre, textoEnsenanza(p.ensenanzaCurso, p.especialidad))}
    <tr>
      <td style="padding:24px 40px 0;">
${cuadro}
      </td>
    </tr>
${avisoFng}
${bloqueModelo046(t, totalAIngresar)}

    <tr>
      <td style="padding:24px 40px 0;">
${bloqueJustificante(t, queAportar)}
        ${p.notaAdicional?.trim() ? `<div style="margin-top:18px;">${textoAParrafos(p.notaAdicional)}</div>` : ""}
        <p style="margin:18px 0 0;font-size:15px;color:#334155;line-height:1.75;">Un cordial saludo,<br><strong>Secretaría del CPM Marcos Redondo</strong></p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 40px 0;">
        <div style="border-top:1px solid #e2e8f0;padding-top:14px;font-size:11px;color:#64748b;line-height:1.6;">
          <p style="margin:0;"><strong>Normativa:</strong> Orden 68/2022, de 25 de marzo, de la Consejería de Educación, Cultura y Deportes, publicada en el DOCM el día 1 de abril de 2022 (AÑO XLI Núm. 64).</p>
        </div>
      </td>
    </tr>`;

  return marco({
    tema: t,
    titulo: "Pago de la tasa de matrícula",
    icono: "💶",
    encabezado: "Pago de la tasa de matrícula",
    subtitulo: `Beca no admitida · Curso ${p.curso}`,
    cuerpo,
    pie: "Puede responder a este correo para enviarnos el justificante del pago en PDF.",
  });
}
