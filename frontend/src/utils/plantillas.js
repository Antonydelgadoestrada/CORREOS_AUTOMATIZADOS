import { calcularFechaFin } from './fechas';
import { textoNorma, textoTipo } from './normas';

// Valores que el Word trae ya escritos
export const ANALISIS_POR_DEFECTO = 'ACORDE A LOS REQUERIMIENTOS DE LA OT';
export const VIATICOS_POR_DEFECTO = 'A CARGO DE CAAE';

export const NOMBRES_DOCUMENTO = {
  interna: 'Planificación Interna',
  externa: 'Planificación Externa',
  orden_trabajo: 'Orden de Trabajo',
};

const aHTML = (texto) => String(texto)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/\r?\n/g, '<br>');

const BADGE = 'padding:4px 10px;border-radius:4px;display:inline-block;';
const ESTILOS_BADGE = {
  norma: `${BADGE}background-color:#e0f2fe;color:#0369a1;font-weight:700;font-size:12.5px;border:1px solid #bae6fd;`,
  modalidad: `${BADGE}background-color:#fef3c7;color:#92400e;font-weight:600;font-size:12px;border:1px solid #fde68a;`,
};

const renderValor = (valor, estilo) => {
  const texto = aHTML(valor);
  if (ESTILOS_BADGE[estilo]) return `<span style="${ESTILOS_BADGE[estilo]}">${texto}</span>`;
  if (estilo === 'destacado') return `<span style="font-weight:700;color:#0f172a;">${texto}</span>`;
  if (estilo === 'porNorma') {
    return String(valor)
      .split('\n')
      .map((linea) => (linea.startsWith('•')
        ? `<div style="line-height:1.5;">${aHTML(linea)}</div>`
        : `<div style="font-weight:700;color:#0369a1;margin-top:4px;">${aHTML(linea)}</div>`))
      .join('');
  }
  return texto;
};

// Helper institucional para estructurar afiches y comunicados ejecutivos oficiales
const generarHTML = ({
  titulo,
  subtitulo = 'Comunicado Oficial de Inspección y Certificación',
  saludo,
  explicacion,
  filas = [],
  indicaciones,
  aviso,
}) => {
  const filasHTML = filas
    .map(([etiqueta, valor, estilo]) => `
        <tr>
          <td style="background-color:#f8fafc;padding:11px 16px;font-size:12px;font-weight:700;color:#334155;width:38%;border-bottom:1px solid #e2e8f0;border-right:1px solid #e2e8f0;text-transform:uppercase;letter-spacing:0.5px;">
            ${etiqueta}
          </td>
          <td style="background-color:#ffffff;padding:11px 16px;font-size:13px;color:#0f172a;border-bottom:1px solid #e2e8f0;">
            ${renderValor(valor, estilo)}
          </td>
        </tr>`)
    .join('');

  const indicacionesHTML = indicaciones
    ? `
      <div style="background-color:#fffbeb;border-left:4px solid #d97706;border-radius:4px;padding:14px 18px;margin:22px 0 12px 0;color:#78350f;font-size:13px;line-height:1.5;">
        <strong>Indicaciones:</strong><br>${aHTML(indicaciones)}
      </div>`
    : '';

  const avisoHTML = `
      <div style="background-color:#eff6ff;border-left:4px solid #2563eb;border-radius:4px;padding:14px 18px;margin:22px 0 12px 0;color:#1e40af;font-size:13px;line-height:1.5;">
        <strong>${aviso.titulo}:</strong> ${aHTML(aviso.texto)}
      </div>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${titulo}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#f4f6f8;font-family:'Segoe UI',Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f4f6f8;">
  <tr>
    <td align="center">
      <!--[if mso]>
      <table align="center" border="0" cellspacing="0" cellpadding="0" width="680">
      <tr>
      <td align="center" valign="top" width="680">
      <![endif]-->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:680px;background-color:#ffffff;border:1px solid #dcdfe6;border-radius:8px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,0.06);text-align:left;">
        <!-- Banner Superior Institucional -->
        <tr>
          <td style="background-color:#0a2540;padding:24px 28px;border-top:5px solid #0099cc;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td>
                  <div style="font-size:11px;letter-spacing:2px;color:#38bdf8;font-weight:700;text-transform:uppercase;margin-bottom:6px;">
                    CAAE PERÚ &bull; SISTEMA DE GESTIÓN Y AUDITORÍAS
                  </div>
                  <div style="font-size:20px;font-weight:700;color:#ffffff;margin:0 0 4px 0;letter-spacing:-0.2px;">
                    ${titulo}
                  </div>
                  <div style="font-size:12.5px;color:#94a3b8;margin:0;">
                    ${subtitulo}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Contenido Principal -->
        <tr>
          <td style="padding:28px;">
            <p style="font-size:14px;color:#334155;line-height:1.6;margin:0 0 8px 0;font-weight:600;">
              ${saludo}
            </p>
            <p style="font-size:13.5px;color:#475569;line-height:1.6;margin:0 0 20px 0;">
              ${explicacion}
            </p>

            <!-- Tabla de Ficha Técnica -->
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:12px;">
              <thead>
                <tr>
                  <th colspan="2" style="background-color:#f1f5f9;padding:10px 16px;font-size:11.5px;font-weight:700;color:#475569;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #e2e8f0;text-align:left;">
                    Detalles de la Inspección / Auditoría
                  </th>
                </tr>
              </thead>
              <tbody>
                ${filasHTML}
              </tbody>
            </table>

            ${indicacionesHTML}${avisoHTML}

            <!-- Pie Institucional -->
            <div style="border-top:1px solid #e2e8f0;margin-top:24px;padding-top:14px;font-size:11px;color:#64748b;line-height:1.5;">
              Aviso: Este es un comunicado oficial emitido por el Sistema de Planificación de Inspecciones. La información contenida es de carácter confidencial e institucional.
            </div>
          </td>
        </tr>
      </table>
      <!--[if mso]>
      </td>
      </tr>
      </table>
      <![endif]-->
    </td>
  </tr>
</table>
</body>
</html>`;
};

const generarTexto = ({ titulo, saludo, explicacion, filas, indicaciones, aviso }) => [
  titulo,
  saludo,
  explicacion,
  filas
    .map(([etiqueta, valor]) => {
      const texto = String(valor);
      return `${etiqueta.toUpperCase()}: ${texto.includes('\n') ? `\n${texto}` : texto}`;
    })
    .join('\n'),
  indicaciones && `INDICACIONES:\n${indicaciones}`,
  aviso.texto,
].filter(Boolean).join('\n\n');

// Contenido de cada documento. La externa es la interna sin análisis, persona de
// contacto ni indicaciones, y con el teléfono y correo del auditor (según el Word).
const definirDocumento = (tipo, data, contactoAuditor) => {
  const comunes = [
    ['Operador', data.operador, 'destacado'],
    ['Número de Operador', data.numero_operador],
    ['Fecha de Auditoría (Inicio)', data.fecha_inicio, 'destacado'],
    ['Fecha de Auditoría (Fin)', calcularFechaFin(data.fecha_inicio, data.dias_inspeccion), 'destacado'],
    ['Número de Días de Inspección', `${data.dias_inspeccion} día(s)`],
  ];
  const tecnicas = [
    ['Norma', textoNorma(data.normas), 'norma'],
    ['Alcance', data.alcances.join(' + ')],
    ['Tipo', textoTipo(data.normas), 'porNorma'],
  ];
  const lugar = [
    ['Modalidad', data.modalidad, 'modalidad'],
    ['Cultivo / Producto', data.cultivo_producto],
    ['Lugar / Ubicación', data.lugar],
  ];

  if (tipo === 'interna') {
    return {
      titulo: 'PLANIFICACIÓN DE AUDITORÍA INTERNA',
      saludo: 'Estimado compañero(s),',
      explicacion: 'Mediante el presente correo, quiero informarte que se está programando una auditoría según el siguiente cuadro:',
      filas: [
        ...comunes,
        ['Auditor', data.auditor, 'destacado'],
        ...tecnicas,
        ...lugar,
        ['Persona de Contacto', data.persona_contacto],
        ['Análisis', data.analisis],
        ['Viáticos', data.viaticos],
      ],
      indicaciones: data.indicaciones,
      aviso: {
        titulo: '📌 Coordinación Logística',
        texto: '@Administración CAAE Perú; favor de coordinar logística para la auditoría.',
      },
    };
  }

  if (tipo === 'externa') {
    const auditor = [data.auditor, contactoAuditor?.telefono, contactoAuditor?.email].filter(Boolean).join('\n');
    return {
      titulo: 'PLANIFICACIÓN DE AUDITORÍA EXTERNA',
      saludo: 'Estimados, reciban un cordial saludo.',
      explicacion: 'Mediante el presente correo, quiero informarles que se está programando una auditoría para su representada según se detalla en el siguiente cuadro:',
      filas: [
        ...comunes,
        ['Auditor', auditor, 'destacado'],
        ...tecnicas,
        ...lugar,
        ['Viáticos', data.viaticos],
      ],
      aviso: {
        titulo: 'ℹ️ Información al Operador',
        texto: 'Agradecemos brindar las facilidades necesarias al auditor asignado para el correcto desarrollo de la inspección programada.',
      },
    };
  }

  return {
    titulo: 'ORDEN DE TRABAJO (OT)',
    saludo: 'Estimados,',
    explicacion: 'Asignar la OT (ORDEN DE TRABAJO) según el cuadro siguiente:',
    filas: [
      ...comunes,
      ['Auditor', data.auditor, 'destacado'],
      ...tecnicas,
      ['Tema de Formación', data.tema_formacion],
      ['Fecha de Formación', data.fecha_formacion],
      ['Horario de Formación', data.horario_formacion],
      ['Responsable de Formación', data.responsable_formacion],
    ],
    aviso: {
      titulo: '⚠️ Requisito del Auditor',
      texto: '@ enviar tu descarte de conflicto de interés.',
    },
  };
};

// Devuelve el documento en HTML y en texto plano a partir de los mismos datos
export const generarDocumento = (tipo, data, contactoAuditor) => {
  const definicion = definirDocumento(tipo, data, contactoAuditor);
  definicion.filas = definicion.filas.filter(([, valor]) => valor !== undefined && valor !== null && valor !== '');
  return { html: generarHTML(definicion), texto: generarTexto(definicion) };
};

// "Planificacion_Interna_Agro_Norte_2026-01-15"
export const nombreArchivo = (tipo, operador, fechaInicio) =>
  [NOMBRES_DOCUMENTO[tipo], operador, fechaInicio]
    .filter(Boolean)
    .join('_')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '');
