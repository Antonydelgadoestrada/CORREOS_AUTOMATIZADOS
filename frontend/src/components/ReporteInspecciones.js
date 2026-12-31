import React, { useState, useEffect, useRef } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  Box,
  Grid,
  Typography,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  IconButton,
  Drawer,
  Tabs,
  Tab,
  Divider,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import { apiService } from '../utils/apiService';
import { generarDocumento, nombreArchivo } from '../utils/plantillas';
import { descargarElementoComoImagen } from '../utils/htmlToImage';

// Util: descargar contenido como archivo
const descargarArchivo = (nombre, contenido, tipo) => {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// Util: eliminar etiquetas HTML y espacios extra
const stripTags = (input) => {
  if (input === null || input === undefined) return '';
  try {
    return String(input).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  } catch (e) {
    return String(input);
  }
};

const ReporteInspecciones = () => {
  const [inspecciones, setInspecciones] = useState([]);
  const [correos, setCorreos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [inspSeleccionada, setInspSeleccionada] = useState(null);
  const [correosAsociados, setCorreosAsociados] = useState([]);
  const [tabCorreo, setTabCorreo] = useState(0);
  const aficheRef = useRef(null);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    cargarReporte();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cargarReporte = async (anioParam = anio, mesParam = mes) => {
    try {
      setLoading(true);
      setError(null);
      const [data, correosData] = await Promise.all([
        apiService.obtenerInspeccionesPorMes(anioParam, mesParam),
        apiService.obtenerCorreos().catch(() => []),
      ]);
      setInspecciones(data);
      setCorreos(Array.isArray(correosData) ? correosData : []);
    } catch (err) {
      console.error('Error:', err);
      setError('Error al cargar el reporte');
    } finally {
      setLoading(false);
    }
  };

  const handleVerDetalles = (insp) => {
    const asociados = correos.filter(
      (c) =>
        (c.inspeccion_id && String(c.inspeccion_id) === String(insp.id)) ||
        (c.productor && insp.operador && c.productor.toLowerCase() === insp.operador.toLowerCase())
    );
    setInspSeleccionada(insp);
    setCorreosAsociados(asociados);
    setTabCorreo(0);
    setDrawerOpen(true);
  };

  const handleCambiarMes = () => {
    cargarReporte(anio, mes);
  };

  const handleMesAnterior = () => {
    let nuevoMes = mes - 1;
    let nuevoAnio = anio;
    if (nuevoMes < 1) {
      nuevoMes = 12;
      nuevoAnio -= 1;
    }
    setMes(nuevoMes);
    setAnio(nuevoAnio);
    cargarReporte(nuevoAnio, nuevoMes);
  };

  const handleMesSiguiente = () => {
    let nuevoMes = mes + 1;
    let nuevoAnio = anio;
    if (nuevoMes > 12) {
      nuevoMes = 1;
      nuevoAnio += 1;
    }
    setMes(nuevoMes);
    setAnio(nuevoAnio);
    cargarReporte(nuevoAnio, nuevoMes);
  };

  // Parsea strings YYYY-MM-DD en fecha local sin desfases de zona horaria
  const parsearFechaLocal = (fechaStr) => {
    if (!fechaStr) return null;
    const partes = String(fechaStr).split('T')[0].split('-');
    if (partes.length !== 3) return new Date(fechaStr);
    return new Date(parseInt(partes[0], 10), parseInt(partes[1], 10) - 1, parseInt(partes[2], 10));
  };

  // Función para calcular el estado dinámico de la inspección
  const calcularEstado = (inspeccion) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const fechaInicio = parsearFechaLocal(inspeccion.fecha_inicio);
    const fechaFin = parsearFechaLocal(inspeccion.fecha_fin);
    if (!fechaInicio || !fechaFin) {
      return { estado: 'Programada', color: 'warning', icon: '📋' };
    }
    fechaInicio.setHours(0, 0, 0, 0);
    fechaFin.setHours(0, 0, 0, 0);

    // Si ya pasó la fecha fin
    if (hoy > fechaFin) {
      return { estado: 'Finalizada', color: 'success', icon: '✅' };
    }

    // Si está dentro del rango de fechas
    if (hoy >= fechaInicio && hoy <= fechaFin) {
      return { estado: 'En proceso', color: 'info', icon: '⏳' };
    }

    // Si fue reprogramada previamente y es futura
    if (inspeccion.estado === 'reprogramada') {
      return { estado: 'Reprogramada', color: 'default', icon: '🔄' };
    }

    return { estado: 'Programada', color: 'warning', icon: '📋' };
  };

  const obtenerResumen = () => {
    const estados = {};
    inspecciones.forEach((insp) => {
      const estadoInfo = calcularEstado(insp);
      estados[estadoInfo.estado] = (estados[estadoInfo.estado] || 0) + 1;
    });
    return estados;
  };

  const resumen = obtenerResumen();
  const meses = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];

  const formatearFecha = (fecha) => {
    if (!fecha) return '';
    const partes = String(fecha).split('T')[0].split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return String(fecha);
  };

  // Exportar CSV (abrible en Excel)
  const exportarCSV = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const encabezados = [
      'Estado',
      'Operador',
      'Número Operador',
      'Auditor',
      'Fecha Inicio',
      'Fecha Fin',
      'Días',
      'Norma',
      'Alcance',
      'Tipo',
      'Modalidad',
      'Cultivo/Producto',
      'Lugar',
      'Persona Contacto',
    ];

    const filas = data.map((insp) => {
      const estadoInfo = calcularEstado(insp);
      return [
        estadoInfo.estado,
        stripTags(insp.operador) || '',
        stripTags(insp.numero_operador) || '',
        stripTags(insp.auditor) || '',
        formatearFecha(insp.fecha_inicio) || '',
        formatearFecha(insp.fecha_fin) || '',
        insp.dias_inspeccion || '',
        stripTags(insp.norma) || '',
        stripTags(insp.alcance) || '',
        stripTags(insp.tipo) || '',
        stripTags(insp.modalidad) || '',
        stripTags(insp.cultivo_producto) || '',
        stripTags(insp.lugar) || '',
        stripTags(insp.persona_contacto) || '',
      ];
    });

    const csvContent = [encabezados, ...filas]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const nombre = `inspecciones_${mes}-${anio}.csv`;
    descargarArchivo(nombre, csvContent, 'text/csv;charset=utf-8;');
  };

  // Exportar PDF (abre ventana de impresión — el usuario puede guardar como PDF)
  const exportarPDF = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const titulo = `Reporte de inspecciones - ${meses[mes - 1]} ${anio}`;
    const estilo = `
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 6px; font-size: 12px; }
        th { background: #f5f5f5; }
        h2 { margin-bottom: 8px; }
      </style>
    `;

    const filasHtml = data
      .map((insp) => {
        const estadoInfo = calcularEstado(insp);
        return `
          <tr>
            <td>${estadoInfo.estado}</td>
            <td>${stripTags(insp.operador) || ''}</td>
            <td>${stripTags(insp.numero_operador) || ''}</td>
            <td>${stripTags(insp.auditor) || ''}</td>
            <td>${formatearFecha(insp.fecha_inicio)}</td>
            <td>${formatearFecha(insp.fecha_fin)}</td>
            <td>${insp.dias_inspeccion || ''}</td>
            <td>${stripTags(insp.norma) || ''}</td>
            <td>${stripTags(insp.alcance) || ''}</td>
            <td>${stripTags(insp.tipo) || ''}</td>
            <td>${stripTags(insp.modalidad) || ''}</td>
            <td>${stripTags(insp.cultivo_producto) || ''}</td>
            <td>${stripTags(insp.lugar) || ''}</td>
            <td>${stripTags(insp.persona_contacto) || ''}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <html>
        <head><meta charset="utf-8" />${estilo}</head>
        <body>
          <h2>${titulo}</h2>
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Operador</th>
                <th>Nº Operador</th>
                <th>Auditor</th>
                <th>Fecha Inicio</th>
                <th>Fecha Fin</th>
                <th>Días</th>
                <th>Norma</th>
                <th>Alcance</th>
                <th>Tipo</th>
                <th>Modalidad</th>
                <th>Cultivo/Producto</th>
                <th>Lugar</th>
                <th>Persona Contacto</th>
              </tr>
            </thead>
            <tbody>
              ${filasHtml}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const w = window.open('', '_blank', 'noopener');
    if (!w) {
      alert('No se pudo abrir la ventana de impresión. Revisa el bloqueador de ventanas.');
      return;
    }
    w.document.write(html);
    w.document.close();
    // Esperar que cargue y lanzar diálogo de impresión
    w.focus();
    setTimeout(() => {
      w.print();
    }, 500);
  };

  return (
    <Box sx={{ p: 2 }}>
      <Card>
        <CardHeader title="📊 Reporte de Inspecciones" />
        <CardContent>
          {/* Selector de Mes/Año */}
          <Box sx={{ mb: 3, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button variant="outlined" onClick={handleMesAnterior}>
              ◀ Anterior
            </Button>

            <Typography variant="h6" sx={{ minWidth: '200px', textAlign: 'center' }}>
              {meses[mes - 1]} {anio}
            </Typography>

            <Button variant="outlined" onClick={handleMesSiguiente}>
              Siguiente ▶
            </Button>

            <TextField
              type="number"
              label="Año"
              value={anio}
              onChange={(e) => setAnio(parseInt(e.target.value))}
              size="small"
              sx={{ width: '100px' }}
            />

            <TextField
              type="number"
              label="Mes"
              value={mes}
              onChange={(e) => setMes(Math.min(12, Math.max(1, parseInt(e.target.value) || 1)))}
              size="small"
              sx={{ width: '100px' }}
              inputProps={{ min: 1, max: 12 }}
            />

            <Button variant="contained" onClick={handleCambiarMes}>
              🔍 Buscar
            </Button>
            <Button variant="outlined" onClick={() => exportarCSV(inspecciones)}>
              📥 Exportar Excel (CSV)
            </Button>
            <Button variant="outlined" onClick={() => exportarPDF(inspecciones)}>
              📄 Exportar PDF
            </Button>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {/* Resumen */}
          {!loading && inspecciones.length > 0 && (
            <Box
              sx={{
                mb: 3,
                p: 2,
                backgroundColor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                borderRadius: 2,
                border: (theme) => `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
                📈 Resumen del mes
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ color: '#ff9800', fontWeight: 'bold' }}>
                      {resumen['Programada'] || 0}
                    </Typography>
                    <Typography variant="caption">Programadas</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ color: '#2196f3', fontWeight: 'bold' }}>
                      {resumen['En proceso'] || 0}
                    </Typography>
                    <Typography variant="caption">En Proceso</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ color: '#4caf50', fontWeight: 'bold' }}>
                      {resumen['Finalizada'] || 0}
                    </Typography>
                    <Typography variant="caption">Finalizadas</Typography>
                  </Box>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ color: '#9e9e9e', fontWeight: 'bold' }}>
                      {resumen['Reprogramada'] || 0}
                    </Typography>
                    <Typography variant="caption">Reprogramadas</Typography>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          )}

          {/* Tabla de Inspecciones */}
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : inspecciones.length === 0 ? (
            <Alert severity="info">No hay inspecciones para este mes</Alert>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead sx={{ backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Estado</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Operador</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Auditor</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Fecha Inicio</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Fecha Fin</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Norma</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Alcance</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Lugar</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }} align="center">Ver</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {inspecciones.map((insp) => {
                    const estadoInfo = calcularEstado(insp);
                    return (
                      <TableRow key={insp.id} hover>
                        <TableCell>
                          <Chip
                            icon={<span>{estadoInfo.icon}</span>}
                            label={estadoInfo.estado}
                            color={estadoInfo.color}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{stripTags(insp.operador)}</TableCell>
                        <TableCell>{stripTags(insp.auditor)}</TableCell>
                        <TableCell>{formatearFecha(insp.fecha_inicio)}</TableCell>
                        <TableCell>{formatearFecha(insp.fecha_fin)}</TableCell>
                        <TableCell>{stripTags(insp.norma)}</TableCell>
                        <TableCell>{stripTags(insp.alcance)}</TableCell>
                        <TableCell>{stripTags(insp.lugar)}</TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleVerDetalles(insp)}
                            title="Ver correos y detalles"
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Información adicional */}
          {!loading && inspecciones.length > 0 && (
            <Box sx={{ mt: 3, p: 2, backgroundColor: '#f9f9f9', borderRadius: 1 }}>
              <Typography variant="caption" color="textSecondary">
                <strong>Total de inspecciones:</strong> {inspecciones.length}
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                📋 <strong>Leyenda de estados:</strong>
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                📋 Programada = Inspección programada para futuro
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                ⏳ En proceso = Inspección ocurriendo hoy
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                ✅ Finalizada = Inspección completada
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                🔄 Reprogramada = Inspección que fue reprogramada
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Drawer lateral derecho con correos (Interna / Externa / OT) y detalles */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 620 }, p: 3 } }}
      >
        {inspSeleccionada && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6">
                📋 {stripTags(inspSeleccionada.operador)} — Detalles y Correos
              </Typography>
              <IconButton onClick={() => setDrawerOpen(false)} size="small">
                <CloseIcon />
              </IconButton>
            </Box>
            <Typography variant="caption" color="textSecondary" display="block" sx={{ mb: 2 }}>
              Del {formatearFecha(inspSeleccionada.fecha_inicio)} al {formatearFecha(inspSeleccionada.fecha_fin)} · Auditor: {stripTags(inspSeleccionada.auditor) || 'N/A'}
            </Typography>
            <Divider sx={{ mb: 2 }} />

            <Tabs
              value={tabCorreo}
              onChange={(_, v) => setTabCorreo(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
            >
              <Tab label="Planificación Interna" />
              <Tab label="Planificación Externa" />
              <Tab label="Orden de Trabajo" />
            </Tabs>

            {(() => {
              const tipos = ['interna', 'externa', 'orden_trabajo'];
              const tipoActual = tipos[tabCorreo] || 'interna';
              const correoGuardado = correosAsociados.find((c) => {
                const a = (c.asunto || '').toLowerCase();
                if (tipoActual === 'interna') return a.includes('interna');
                if (tipoActual === 'externa') return a.includes('externa');
                return a.includes('orden');
              });

              const normasFallback =
                Array.isArray(inspSeleccionada.normas) && inspSeleccionada.normas.length > 0
                  ? inspSeleccionada.normas
                  : inspSeleccionada.norma
                  ? [{
                      norma: inspSeleccionada.norma,
                      lineas: [{
                        alcance: inspSeleccionada.alcance || '',
                        tipo: inspSeleccionada.tipo || '',
                        visitas: 1,
                      }],
                    }]
                  : [];

              const docGenerado = generarDocumento(tipoActual, {
                operador: inspSeleccionada.operador || '',
                numero_operador: inspSeleccionada.numero_operador || '',
                fecha_inicio: inspSeleccionada.fecha_inicio || '',
                dias_inspeccion: inspSeleccionada.dias_inspeccion || 1,
                auditor: inspSeleccionada.auditor || '',
                norma: inspSeleccionada.norma || '',
                normas: normasFallback,
                alcance: inspSeleccionada.alcance || '',
                alcances: Array.isArray(inspSeleccionada.alcances) ? inspSeleccionada.alcances : [],
                tipo: inspSeleccionada.tipo || '',
                modalidad: inspSeleccionada.modalidad || '',
                cultivo_producto: inspSeleccionada.cultivo_producto || '',
                lugar: inspSeleccionada.lugar || '',
                persona_contacto: inspSeleccionada.persona_contacto || '',
                analisis: inspSeleccionada.analisis || '',
                viaticos: inspSeleccionada.viaticos || '',
                indicaciones: inspSeleccionada.indicaciones || '',
              });

              const archivoNombre = `${nombreArchivo(tipoActual, inspSeleccionada.operador, inspSeleccionada.fecha_inicio)}.png`;

              return (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<DownloadIcon />}
                      onClick={() => {
                        if (correoGuardado?.imagen_base64) {
                          const a = document.createElement('a');
                          a.href = correoGuardado.imagen_base64;
                          a.download = archivoNombre;
                          a.click();
                        } else if (aficheRef.current) {
                          descargarElementoComoImagen(aficheRef.current, archivoNombre);
                        }
                      }}
                    >
                      Descargar Imagen (PNG)
                    </Button>
                  </Box>

                  {correoGuardado?.imagen_base64 ? (
                    <Box sx={{ textAlign: 'center' }}>
                      <img
                        src={correoGuardado.imagen_base64}
                        alt={archivoNombre}
                        style={{ maxWidth: '100%', borderRadius: 8 }}
                      />
                    </Box>
                  ) : (
                    <Box
                      ref={aficheRef}
                      sx={{
                        backgroundColor: '#ffffff',
                        color: '#1e293b',
                        p: 2,
                        borderRadius: 2,
                        border: '1px solid #dcdfe6',
                        overflowX: 'auto',
                      }}
                      dangerouslySetInnerHTML={{
                        __html: correoGuardado?.contenido_html || docGenerado.html,
                      }}
                    />
                  )}
                </Box>
              );
            })()}
          </Box>
        )}
      </Drawer>
    </Box>
  );
};

export default ReporteInspecciones;
