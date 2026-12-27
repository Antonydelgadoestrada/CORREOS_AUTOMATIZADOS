import React, { useState, useEffect, useRef } from 'react';
import {
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardHeader,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Switch,
  FormControlLabel,
  Tooltip,
  Chip,
  Divider,
  Typography,
  Tabs,
  Tab,
  Checkbox,
  ListItemText,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ImageIcon from '@mui/icons-material/Image';
import CodeIcon from '@mui/icons-material/Code';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import html2canvas from 'html2canvas';
import { apiService } from '../utils/apiService';
import { calcularFechaFin } from '../utils/fechas';
import { capturarHTML } from '../utils/htmlToImage';
import { actualizarNormas, textoNorma, textoTipo } from '../utils/normas';
import {
  ANALISIS_POR_DEFECTO,
  NOMBRES_DOCUMENTO,
  VIATICOS_POR_DEFECTO,
  generarDocumento,
  nombreArchivo,
} from '../utils/plantillas';
import NormasPlanificacion from './NormasPlanificacion';

const FORM_INICIAL = {
  destinatario: '',
  destinatario_externa: '',
  operador: '',
  numero_operador: '',
  fecha_inicio: '',
  dias_inspeccion: 1,
  auditor: '',
  normas: [],
  alcances: [],
  modalidad: '',
  cultivo_producto: '',
  lugar: '',
  persona_contacto: '',
  analisis: '',
  viaticos: '',
  indicaciones: '',
  tema_formacion: '',
  fecha_formacion: '',
  horario_formacion: '',
  responsable_formacion: '',
};

const PLANTILLAS = [
  { id: 1, tipo: 'interna' },
  { id: 2, tipo: 'externa' },
  { id: 3, tipo: 'orden_trabajo' },
];

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const EmailForm = () => {
  const [opciones, setOpciones] = useState({});
  const [selectedPlantilla, setSelectedPlantilla] = useState('');
  const [firma, setFirma] = useState(null);
  const [contactosAuditores, setContactosAuditores] = useState({});
  
  const [formData, setFormData] = useState(FORM_INICIAL);

  const [loading, setLoading] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [copiadoExito, setCopiadoExito] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('success');
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  // Documentos por generar: la interna siempre va acompañada de la externa
  const [documentos, setDocumentos] = useState([]);
  const [documentoActivo, setDocumentoActivo] = useState(0);
  const [enviarComoImagen, setEnviarComoImagen] = useState(true);
  const previewRef = useRef(null);

  // Cargar plantillas y opciones al montar
  useEffect(() => {
    cargarPlantillasYOpciones();
  }, []);

  const cargarPlantillasYOpciones = async () => {
    try {
      // Cargar opciones del backend
      const data = await apiService.obtenerOpciones();
      setOpciones(data);

      // Cargar firma del backend
      const firmaData = await apiService.obtenerFirma();
      if (firmaData) {
        setFirma(firmaData);
      }

      setContactosAuditores((await apiService.obtenerContactosAuditores()) || {});
    } catch (error) {
      console.error('Error cargando plantillas:', error);
      setMessageType('error');
      setMessage(`❌ No se pudieron cargar las opciones: ${error.message}`);
    }
  };

  const handlePlantillaChange = (e) => {
    const id = e.target.value;
    setSelectedPlantilla(id);
    // Limpiar campos específicos de otras plantillas
    setFormData({
      ...formData,
      analisis: id === '1' ? ANALISIS_POR_DEFECTO : '',
      viaticos: id === '3' ? '' : VIATICOS_POR_DEFECTO,
      indicaciones: '',
      tema_formacion: '',
      fecha_formacion: '',
      horario_formacion: '',
      responsable_formacion: '',
      persona_contacto: '',
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleNormasChange = (e) => {
    setFormData({
      ...formData,
      normas: actualizarNormas(formData.normas, e.target.value, opciones['Norma base']),
    });
  };

  const handleOpenOutlook = (e) => {
    e.preventDefault();

    const plantilla = PLANTILLAS.find(p => String(p.id) === selectedPlantilla);
    if (!plantilla) {
      setMessageType('error');
      setMessage('❌ Selecciona una plantilla');
      return;
    }

    // La orden interna genera los dos documentos: interna y externa
    const esInterna = plantilla.tipo === 'interna';
    const tipos = esInterna ? ['interna', 'externa'] : [plantilla.tipo];

    setDocumentos(tipos.map((tipo) => {
      const { html, texto } = generarDocumento(tipo, formData, contactosAuditores[formData.auditor]);
      return {
        tipo,
        nombre: NOMBRES_DOCUMENTO[tipo],
        archivo: nombreArchivo(tipo, formData.operador, formData.fecha_inicio),
        destinatario: esInterna && tipo === 'externa' ? formData.destinatario_externa : formData.destinatario,
        asunto: `${NOMBRES_DOCUMENTO[tipo]} - ${formData.operador}`,
        contenidoTexto: texto + generarFirmaTexto(),
        contenidoHTML: html.replace(/<\/body\s*>/i, () => `${generarFirmaHTML()}</body>`),
      };
    }));
    setDocumentoActivo(0);
    setMessage(null);
    setOpenConfirmDialog(true);
  };

  // Copia el afiche institucional directamente al portapapeles del sistema
  const handleCopiarPortapapeles = async () => {
    if (!previewRef.current) return;
    setCopiando(true);
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        scrollX: 0,
        scrollY: 0,
      });

      canvas.toBlob(async (blob) => {
        if (!blob) {
          setMessage('❌ No se pudo procesar la imagen para el portapapeles.');
          setMessageType('error');
          setCopiando(false);
          return;
        }

        try {
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob })
            ]);
            setCopiadoExito(true);
            setMessage('📋 ¡Afiche institucional copiado al portapapeles! Puedes pegarlo directamente en tu Outlook con Ctrl + V.');
            setMessageType('success');
            setTimeout(() => setCopiadoExito(false), 4000);
          } else {
            setMessage('⚠️ Tu navegador no admite copiado directo de imágenes.');
            setMessageType('warning');
          }
        } catch (clipErr) {
          console.error('Error al copiar al portapapeles:', clipErr);
          setMessage('⚠️ Permiso denegado para el portapapeles. Puedes usar el borrador .eml descargado.');
          setMessageType('warning');
        } finally {
          setCopiando(false);
        }
      }, 'image/png');
    } catch (err) {
      console.error('Error capturando afiche:', err);
      setMessage(`❌ Error al capturar afiche: ${err.message}`);
      setMessageType('error');
      setCopiando(false);
    }
  };

  const handleConfirmarEnvio = async () => {
    setLoading(true);
    try {
      // Primero se preparan todas las imágenes: si una falla, no se registra nada a medias
      const listos = [];
      for (const doc of documentos) {
        const imagen = enviarComoImagen ? await capturarHTML(extraerParaPreview(doc.contenidoHTML)) : null;
        listos.push({ ...doc, imagen });
      }

      for (const doc of listos) {
        await apiService.enviarCorreo({
          destinatario: doc.destinatario || 'Sin destinatario',
          asunto: doc.asunto,
          contenido: doc.contenidoTexto,
          productor: formData.operador,
          contenido_html: doc.contenidoHTML,
          imagen_base64: doc.imagen,
          modo_envio: enviarComoImagen ? 'imagen' : 'html',
        });
      }

      // Una sola inspección en el calendario, aunque salgan dos documentos
      await apiService.crearEvento({
        operador: formData.operador,
        numero_operador: formData.numero_operador,
        fecha_inicio: formData.fecha_inicio,
        fecha_fin: calcularFechaFin(formData.fecha_inicio, formData.dias_inspeccion),
        dias_inspeccion: formData.dias_inspeccion,
        auditor: formData.auditor,
        norma: textoNorma(formData.normas),
        alcance: formData.alcances.join(' + '),
        tipo: textoTipo(formData.normas),
        modalidad: formData.modalidad,
        cultivo_producto: formData.cultivo_producto,
        lugar: formData.lugar,
        persona_contacto: formData.persona_contacto,
      });

      for (const doc of listos) {
        descargarBorradorOutlook(doc);
        await esperar(500); // el navegador puede perder descargas simultáneas
      }

      setMessageType('success');
      setMessage(`✅ Descargado: ${listos.map(d => `${d.archivo}.eml`).join(' y ')}. Abre cada archivo para enviarlo desde Outlook.`);
      setFormData(FORM_INICIAL);
      setSelectedPlantilla('');
    } catch (error) {
      setMessageType('error');
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setOpenConfirmDialog(false);
      setLoading(false);
    }
  };

  // Convierte texto UTF-8 a Base64 sin pérdida de caracteres en español
  const stringToBase64 = (str) => {
    if (!str) return '';
    try {
      const bytes = new TextEncoder().encode(str);
      let binary = '';
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    } catch (e) {
      console.error('Error codificando a base64:', e);
      return '';
    }
  };

  // Divide líneas a máximo 76 caracteres para cumplir con RFC 2045 (evita imágenes en blanco en Outlook)
  const wrap76 = (str) => {
    if (!str) return '';
    return str.match(/.{1,76}/g)?.join('\r\n') || '';
  };

  // Codifica asuntos con caracteres especiales según RFC 2047
  const encodeSubjectRFC2047 = (subject) => {
    if (!subject) return 'Sin Asunto';
    if (/^[\x20-\x7E]*$/.test(subject)) {
      return subject;
    }
    const b64 = stringToBase64(subject);
    return `=?UTF-8?B?${b64}?=`;
  };

  // Descarga un archivo .eml conforme a RFC que Outlook abre como borrador pre-rellenado
  const descargarBorradorOutlook = ({ destinatario, asunto, contenidoHTML, contenidoTexto, archivo, imagen: imagenBase64 }) => {
    let emlContent;
    const boundaryRelated = `----=_Part_Rel_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const boundaryAlt = `----=_Part_Alt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const subjectEncoded = encodeSubjectRFC2047(asunto);
    const dateRfc2822 = new Date().toUTCString();
    const messageId = `<${Date.now()}.${Math.random().toString(36).substring(2, 9)}@institucion.local>`;

    if (imagenBase64) {
      const base64Data = imagenBase64.replace(/^data:image\/[^;]+;base64,/, '');
      const wrappedImage = wrap76(base64Data);

      // Plantilla HTML optimizada para Outlook de escritorio que referencia la imagen por CID
      const htmlParaOutlook = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!--[if mso]>
  <style type="text/css">
    body, table, td, p, a { font-family: Arial, Helvetica, sans-serif !important; }
  </style>
  <![endif]-->
</head>
<body style="margin:0;padding:16px 0;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f4f6f8;">
    <tr>
      <td align="center" style="padding:10px 0;">
        <!--[if mso]>
        <table align="center" border="0" cellspacing="0" cellpadding="0" width="680">
        <tr>
        <td align="center" valign="top" width="680">
        <![endif]-->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:680px;background-color:#ffffff;border:1px solid #dcdfe6;border-radius:8px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
          <tr>
            <td align="center" style="padding:0;margin:0;line-height:0;font-size:0;">
              <img src="cid:afiche_institucional" alt="${asunto}" border="0" width="680" style="display:block;width:100%;max-width:680px;height:auto;border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic;">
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

      const wrappedText = wrap76(stringToBase64(contenidoTexto || asunto));
      const wrappedHtml = wrap76(stringToBase64(htmlParaOutlook));

      emlContent = [
        'X-Unsent: 1',
        'MIME-Version: 1.0',
        `To: ${destinatario || ''}`,
        `Subject: ${subjectEncoded}`,
        `Date: ${dateRfc2822}`,
        `Message-ID: ${messageId}`,
        `Content-Type: multipart/related; boundary="${boundaryRelated}"; type="multipart/alternative"`,
        '',
        `--${boundaryRelated}`,
        `Content-Type: multipart/alternative; boundary="${boundaryAlt}"`,
        '',
        `--${boundaryAlt}`,
        'Content-Type: text/plain; charset=UTF-8; format=flowed',
        'Content-Transfer-Encoding: base64',
        '',
        wrappedText,
        '',
        `--${boundaryAlt}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        wrappedHtml,
        '',
        `--${boundaryAlt}--`,
        '',
        `--${boundaryRelated}`,
        'Content-Type: image/png; name="afiche_institucional.png"',
        'Content-Transfer-Encoding: base64',
        'Content-ID: <afiche_institucional>',
        'Content-Disposition: inline; filename="afiche_institucional.png"',
        '',
        wrappedImage,
        '',
        `--${boundaryRelated}--`,
      ].join('\r\n');
    } else {
      const wrappedText = wrap76(stringToBase64(contenidoTexto || asunto));
      const wrappedHtml = wrap76(stringToBase64(contenidoHTML));

      emlContent = [
        'X-Unsent: 1',
        'MIME-Version: 1.0',
        `To: ${destinatario || ''}`,
        `Subject: ${subjectEncoded}`,
        `Date: ${dateRfc2822}`,
        `Message-ID: ${messageId}`,
        `Content-Type: multipart/alternative; boundary="${boundaryAlt}"`,
        '',
        `--${boundaryAlt}`,
        'Content-Type: text/plain; charset=UTF-8; format=flowed',
        'Content-Transfer-Encoding: base64',
        '',
        wrappedText,
        '',
        `--${boundaryAlt}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        wrappedHtml,
        '',
        `--${boundaryAlt}--`,
      ].join('\r\n');
    }

    const blob = new Blob([emlContent], { type: 'message/rfc822' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${archivo}.eml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  // Extrae contenido limpio del <body> para el preview sin contaminar el componente React
  const extraerParaPreview = (htmlCompleto) => {
    if (!htmlCompleto) return '';
    const bodyMatch = htmlCompleto.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : htmlCompleto;
  };

  const generarFirmaHTML = () => {
    if (!firma) return '';
    
    let firmaHTML = '<hr style="border: none; border-top: 2px solid #cccccc; margin: 20px 0;">';
    firmaHTML += '<div style="font-family: Arial, sans-serif; color: #333; font-size: 12px; margin-top: 20px;">';
    
    if (firma.nombre) {
      firmaHTML += `<div style="font-weight: bold; font-size: 13px; margin-bottom: 5px;">${firma.nombre}</div>`;
    }
    
    if (firma.cargo) {
      firmaHTML += `<div style="color: #666; margin-bottom: 5px;">${firma.cargo}</div>`;
    }
    
    if (firma.empresa_nombre) {
      firmaHTML += `<div style="font-weight: bold; margin-bottom: 10px;">${firma.empresa_nombre}</div>`;
    }
    
    if (firma.telefono || firma.email || firma.web) {
      firmaHTML += '<div style="margin-bottom: 10px;">';
      if (firma.telefono) firmaHTML += `<div>☎️ ${firma.telefono}</div>`;
      if (firma.email) firmaHTML += `<div>📧 <a href="mailto:${firma.email}">${firma.email}</a></div>`;
      if (firma.web) firmaHTML += `<div>🌐 <a href="https://${firma.web}" target="_blank">${firma.web}</a></div>`;
      firmaHTML += '</div>';
    }
    
    if (firma.imagen_base64) {
      const maxWidth = '150px';
      firmaHTML += `<div style="margin-top: 10px;"><img src="${firma.imagen_base64}" style="max-width: ${maxWidth}; height: auto;"></div>`;
    }
    
    if (firma.contenido_html) {
      firmaHTML += `<div style="margin-top: 10px; color: #666;">${firma.contenido_html}</div>`;
    }
    
    firmaHTML += '</div>';
    return firmaHTML;
  };

  const generarFirmaTexto = () => {
    if (!firma) return '';
    
    let firmaTexto = '\n\n' + '─'.repeat(60) + '\n';
    
    if (firma.nombre) {
      firmaTexto += `${firma.nombre}\n`;
    }
    
    if (firma.cargo) {
      firmaTexto += `${firma.cargo}\n`;
    }
    
    if (firma.empresa_nombre) {
      firmaTexto += `${firma.empresa_nombre}\n`;
    }
    
    if (firma.telefono || firma.email || firma.web) {
      firmaTexto += '\n';
      if (firma.telefono) firmaTexto += `☎️ ${firma.telefono}\n`;
      if (firma.email) firmaTexto += `📧 ${firma.email}\n`;
      if (firma.web) firmaTexto += `🌐 ${firma.web}\n`;
    }
    
    if (firma.contenido_html) {
      // Quitar tags HTML para el texto plano
      const textoLimpio = firma.contenido_html.replace(/<[^>]*>/g, '');
      firmaTexto += `\n${textoLimpio}\n`;
    }
    
    return firmaTexto;
  };

  // Normas elegidas, los desplegables propios de cada una y el alcance general
  const renderNormas = () => (
    <>
      <TextField
        select
        fullWidth
        required
        sx={{ mb: 2 }}
        label="Normas (puedes elegir varias)"
        value={formData.normas.map(n => n.norma)}
        onChange={handleNormasChange}
        slotProps={{ select: { multiple: true, renderValue: () => textoNorma(formData.normas) } }}
      >
        {(opciones['Norma base'] || []).map(opt => (
          <MenuItem key={opt} value={opt}>
            <Checkbox checked={formData.normas.some(n => n.norma === opt)} />
            <ListItemText primary={opt} />
          </MenuItem>
        ))}
      </TextField>

      <NormasPlanificacion
        normas={formData.normas}
        opciones={opciones}
        onChange={(normas) => setFormData({ ...formData, normas })}
      />

      <TextField
        select
        fullWidth
        sx={{ mb: 2 }}
        label="Alcance general (puedes elegir varios)"
        name="alcances"
        value={formData.alcances}
        onChange={handleChange}
        slotProps={{ select: { multiple: true, renderValue: (elegidos) => elegidos.join(' + ') } }}
      >
        {(opciones.Alcance || []).map(opt => (
          <MenuItem key={opt} value={opt}>
            <Checkbox checked={formData.alcances.includes(opt)} />
            <ListItemText primary={opt} />
          </MenuItem>
        ))}
      </TextField>
    </>
  );

  const documentoVisible = documentos[documentoActivo];

  return (
    <Card sx={{ maxWidth: 800, margin: '0 auto' }}>
      <CardHeader title="📧 Enviar Correo - Sistema de Plantillas" />
      <CardContent>
        {message && <Alert severity={messageType} sx={{ mb: 2 }}>{message}</Alert>}

        <Box component="form" onSubmit={handleOpenOutlook}>
          {/* Selector de Plantilla */}
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Selecciona Plantilla</InputLabel>
            <Select
              value={selectedPlantilla}
              label="Selecciona Plantilla"
              onChange={handlePlantillaChange}
              required
            >
              {PLANTILLAS.map(p => (
                <MenuItem key={p.id} value={String(p.id)}>{NOMBRES_DOCUMENTO[p.tipo]}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {!selectedPlantilla && (
            <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
              Seleccione la plantilla a utilizar
            </Typography>
          )}

          {selectedPlantilla && (
            <>
              {/* Campos comunes */}
              <TextField
                fullWidth
                label={selectedPlantilla === '1' ? 'Email Destinatario de la interna' : 'Email Destinatario'}
                name="destinatario"
                type="email"
                value={formData.destinatario}
                onChange={handleChange}
                margin="normal"
                required
              />

              {selectedPlantilla === '1' && (
                <TextField
                  fullWidth
                  label="Email del operador (para la externa)"
                  name="destinatario_externa"
                  type="email"
                  value={formData.destinatario_externa}
                  onChange={handleChange}
                  margin="normal"
                  helperText="La externa se genera junto con la interna. Si lo dejas vacío, completas el destinatario en Outlook."
                />
              )}

              <TextField
                fullWidth
                label="Operador"
                name="operador"
                value={formData.operador}
                onChange={handleChange}
                margin="normal"
                required
              />

              <TextField
                fullWidth
                label="Número de Operador"
                name="numero_operador"
                value={formData.numero_operador}
                onChange={handleChange}
                margin="normal"
              />

              <TextField
                fullWidth
                label="Fecha de Inicio"
                name="fecha_inicio"
                type="date"
                value={formData.fecha_inicio}
                onChange={handleChange}
                margin="normal"
                InputLabelProps={{ shrink: true }}
                required
              />

              {formData.fecha_inicio && (
                <TextField
                  fullWidth
                  label="Fecha Fin (Calculada)"
                  value={calcularFechaFin(formData.fecha_inicio, formData.dias_inspeccion)}
                  margin="normal"
                  disabled
                  InputLabelProps={{ shrink: true }}
                />
              )}

              <TextField
                fullWidth
                label="Número de Días de Inspección"
                name="dias_inspeccion"
                type="number"
                value={formData.dias_inspeccion}
                inputProps={{ min: 1 }}
                onChange={handleChange}
                margin="normal"
                required
              />

              {/* CAMPOS PARA PLANTILLA 1 (Interna) y 2 (Externa) */}
              {(selectedPlantilla === '1' || selectedPlantilla === '2') && (
                <>
                  {/* Auditor - Para Interna y Externa */}
                  {opciones.Auditor && (
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel>Auditor</InputLabel>
                      <Select
                        name="auditor"
                        value={formData.auditor}
                        label="Auditor"
                        onChange={handleChange}
                      >
                        {opciones.Auditor.map(opt => (
                          <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  {renderNormas()}

                  {opciones.Modalidad && (
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel>Modalidad</InputLabel>
                      <Select
                        name="modalidad"
                        value={formData.modalidad}
                        label="Modalidad"
                        onChange={handleChange}
                      >
                        {opciones.Modalidad.map(opt => (
                          <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  <TextField
                    fullWidth
                    label="Cultivo/Producto"
                    name="cultivo_producto"
                    value={formData.cultivo_producto}
                    onChange={handleChange}
                    margin="normal"
                  />

                  <TextField
                    fullWidth
                    label="Lugar"
                    name="lugar"
                    value={formData.lugar}
                    onChange={handleChange}
                    margin="normal"
                  />
                </>
              )}

              {/* CAMPOS PARA PLANTILLA 3 (Orden de Trabajo) */}
              {selectedPlantilla === '3' && (
                <>
                  {opciones.Auditor && (
                    <FormControl fullWidth sx={{ mb: 2 }}>
                      <InputLabel>Auditor</InputLabel>
                      <Select
                        name="auditor"
                        value={formData.auditor}
                        label="Auditor"
                        onChange={handleChange}
                      >
                        {opciones.Auditor.map(opt => (
                          <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  {renderNormas()}
                </>
              )}

              {/* PLANIFICACIÓN INTERNA - Campos adicionales */}
              {selectedPlantilla === '1' && (
                <>
                  <TextField
                    fullWidth
                    label="Análisis"
                    name="analisis"
                    value={formData.analisis}
                    onChange={handleChange}
                    margin="normal"
                  />
                  <TextField
                    fullWidth
                    label="Viáticos"
                    name="viaticos"
                    value={formData.viaticos}
                    onChange={handleChange}
                    margin="normal"
                  />
                </>
              )}

              {/* PLANIFICACIÓN EXTERNA - Campos adicionales */}
              {selectedPlantilla === '2' && (
                <TextField
                  fullWidth
                  label="Viáticos"
                  name="viaticos"
                  value={formData.viaticos}
                  onChange={handleChange}
                  margin="normal"
                />
              )}

              {/* ORDEN DE TRABAJO - Campos de Formación */}
              {selectedPlantilla === '3' && (
                <>
                  <TextField
                    fullWidth
                    label="Tema de Formación"
                    name="tema_formacion"
                    value={formData.tema_formacion}
                    onChange={handleChange}
                    margin="normal"
                  />
                  <TextField
                    fullWidth
                    label="Fecha de Formación"
                    name="fecha_formacion"
                    type="date"
                    value={formData.fecha_formacion}
                    onChange={handleChange}
                    margin="normal"
                    InputLabelProps={{ shrink: true }}
                  />
                  <TextField
                    fullWidth
                    label="Horario de Formación"
                    name="horario_formacion"
                    value={formData.horario_formacion}
                    onChange={handleChange}
                    margin="normal"
                  />
                  <TextField
                    fullWidth
                    label="Responsable de Formación"
                    name="responsable_formacion"
                    value={formData.responsable_formacion}
                    onChange={handleChange}
                    margin="normal"
                  />
                </>
              )}

              {/* Campo Persona de Contacto solo para Planificación Interna */}
              {selectedPlantilla === '1' && (
                <TextField
                  fullWidth
                  label="Persona de Contacto"
                  name="persona_contacto"
                  value={formData.persona_contacto}
                  onChange={handleChange}
                  margin="normal"
                />
              )}

              {selectedPlantilla === '1' && (
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  label="Indicaciones internas"
                  name="indicaciones"
                  value={formData.indicaciones}
                  onChange={handleChange}
                  margin="normal"
                  helperText="Solo salen en la interna; no aparecen en la externa."
                />
              )}

              <Button
                variant="contained"
                type="submit"
                sx={{ mt: 3 }}
                disabled={loading}
                endIcon={loading ? <CircularProgress size={20} /> : <OpenInNewIcon />}
              >
                {loading ? 'Preparando...' : 'Vista previa y enviar'}
              </Button>
            </>
          )}
        </Box>

        {selectedPlantilla && (
          <Alert severity="info" sx={{ mt: 3 }}>
            <strong>Cómo funciona:</strong> Completa el formulario y haz clic en "Vista previa y enviar".
            Se abre un diálogo donde puedes ver exactamente cómo quedará el correo, elegir si enviarlo como
            <strong> imagen</strong> o <strong>HTML</strong>, y al confirmar se descarga automáticamente un
            archivo <strong>.eml</strong> que abre Outlook con el destinatario, asunto y cuerpo ya rellenados — solo tienes que darle a Enviar.
            Con la <strong>Planificación Interna</strong> se descargan dos archivos: la interna y la externa.
          </Alert>
        )}
      </CardContent>

      {/* Diálogo de Confirmación con Preview */}
      <Dialog open={openConfirmDialog} onClose={() => !loading && setOpenConfirmDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Confirmar Envío de Correo</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {/* Datos del correo */}
          {documentos.length > 1 && (
            <Tabs value={documentoActivo} onChange={(_, i) => setDocumentoActivo(i)} sx={{ mb: 2 }}>
              {documentos.map(d => <Tab key={d.tipo} label={d.nombre} />)}
            </Tabs>
          )}
          {documentoVisible && (
            <Box
              sx={{
                backgroundColor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
                border: (theme) => `1px solid ${theme.palette.divider}`,
                p: 1.5,
                borderRadius: 1,
                mb: 2,
                fontSize: 13,
              }}
            >
              <div><strong>Para:</strong> {documentoVisible.destinatario || 'Sin destinatario (lo completas en Outlook)'}</div>
              <div><strong>Asunto:</strong> {documentoVisible.asunto}</div>
              <div><strong>Archivo:</strong> {documentoVisible.archivo}.eml</div>
            </Box>
          )}

          {/* Toggle imagen / HTML */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Tooltip title="Convierte el correo a imagen PNG antes de enviarlo — renderizado idéntico en cualquier cliente de correo">
              <FormControlLabel
                control={
                  <Switch
                    checked={enviarComoImagen}
                    onChange={(e) => setEnviarComoImagen(e.target.checked)}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {enviarComoImagen
                      ? <><ImageIcon fontSize="small" color="primary" /> <span>Enviar como <strong>imagen</strong></span></>
                      : <><CodeIcon fontSize="small" /> <span>Enviar como <strong>HTML</strong></span></>
                    }
                  </Box>
                }
              />
            </Tooltip>
            <Chip
              size="small"
              label={enviarComoImagen ? 'Recomendado — se ve igual en todos los clientes' : 'Puede variar según el cliente de correo'}
              color={enviarComoImagen ? 'success' : 'warning'}
              variant="outlined"
            />
          </Box>

          <Divider sx={{ mb: 2 }} />

          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
            Vista previa del correo {enviarComoImagen ? '(se enviará como imagen de esta vista)' : '(se enviará como HTML)'}
          </Typography>

          {/* Preview del correo / Afiche institucional */}
          <Box
            sx={{
              border: '1px solid #dcdfe6',
              borderRadius: 2,
              backgroundColor: '#f4f6f8',
              maxHeight: 460,
              overflow: 'auto',
              p: 2,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <Box
              ref={previewRef}
              sx={{
                width: '100%',
                maxWidth: '680px',
                boxSizing: 'border-box',
                backgroundColor: '#ffffff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                borderRadius: '8px',
                overflow: 'hidden',
              }}
              dangerouslySetInnerHTML={{
                __html: documentoVisible ? extraerParaPreview(documentoVisible.contenidoHTML) : '',
              }}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button onClick={() => setOpenConfirmDialog(false)} variant="outlined" disabled={loading || copiando}>
            Corregir
          </Button>
          <Button
            onClick={handleCopiarPortapapeles}
            variant="outlined"
            color="secondary"
            disabled={loading || copiando}
            startIcon={copiando ? <CircularProgress size={16} /> : (copiadoExito ? <CheckCircleIcon color="success" /> : <ContentCopyIcon />)}
          >
            {copiando ? 'Copiando...' : (copiadoExito ? '¡Copiado!' : 'Copiar Afiche (Ctrl+V)')}
          </Button>
          <Button
            onClick={handleConfirmarEnvio}
            variant="contained"
            disabled={loading || copiando}
            startIcon={loading ? <CircularProgress size={16} /> : (enviarComoImagen ? <ImageIcon /> : <CodeIcon />)}
          >
            {loading
              ? (enviarComoImagen ? 'Capturando afiche...' : 'Guardando...')
              : `${documentos.length > 1 ? 'Descargar interna y externa' : 'Abrir en Outlook'} (${enviarComoImagen ? 'Afiche PNG' : 'HTML'})`
            }
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default EmailForm;
