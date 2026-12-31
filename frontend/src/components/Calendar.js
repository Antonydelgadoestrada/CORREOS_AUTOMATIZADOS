import React, { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Card, CardContent, CardHeader, Box, Grid, Typography, Chip, Dialog, DialogContent, DialogTitle, Button, Alert, CircularProgress, TextField, Drawer, Divider } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ImageIcon from '@mui/icons-material/Image';
import { apiService } from '../utils/apiService';
import { calcularFechaFin, contarDias } from '../utils/fechas';
import { descargarElementoComoImagen } from '../utils/htmlToImage';

const LEYENDA = [
  { estado: 'Programada', color: '#ff9800' },
  { estado: 'En proceso', color: '#2196f3' },
  { estado: 'Finalizada', color: '#4caf50' },
  { estado: 'Reprogramada', color: '#9e9e9e' },
];

const Calendar = () => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [openMasDetalles, setOpenMasDetalles] = useState(false);
  const [openReprogramarDialog, setOpenReprogramarDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nuevaFechaInicio, setNuevaFechaInicio] = useState('');
  const [nuevosDias, setNuevosDias] = useState(1);
  const [descargando, setDescargando] = useState(false);
  const calendarRef = useRef(null);
  const capturaRef = useRef(null);

  // La fecha fin siempre sale de la fecha de inicio y el número de días
  const nuevaFechaFin = calcularFechaFin(nuevaFechaInicio, nuevosDias);

  // Cargar eventos de la BD
  useEffect(() => {
    cargarEventos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Parsea strings YYYY-MM-DD en fecha local sin desfases de zona horaria
  const parsearFechaLocal = (fechaStr) => {
    if (!fechaStr) return null;
    const partes = String(fechaStr).split('T')[0].split('-');
    if (partes.length !== 3) return new Date(fechaStr);
    return new Date(parseInt(partes[0], 10), parseInt(partes[1], 10) - 1, parseInt(partes[2], 10));
  };

  // Suma 1 día a la fecha fin para que FullCalendar la trate de forma inclusiva en allDay
  const sumarUnDiaString = (fechaStr) => {
    if (!fechaStr) return fechaStr;
    const partes = String(fechaStr).split('T')[0].split('-');
    if (partes.length !== 3) return fechaStr;
    const d = new Date(parseInt(partes[0], 10), parseInt(partes[1], 10) - 1, parseInt(partes[2], 10));
    d.setDate(d.getDate() + 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Función para calcular el estado dinámico de la inspección
  const calcularEstado = (evento) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    const fechaInicio = parsearFechaLocal(evento.fecha_inicio);
    const fechaFin = parsearFechaLocal(evento.fecha_fin);
    if (!fechaInicio || !fechaFin) {
      return { estado: 'Programada', color: '#ff9800', icon: '📋' };
    }
    fechaInicio.setHours(0, 0, 0, 0);
    fechaFin.setHours(0, 0, 0, 0);

    // Si ya pasó la fecha fin
    if (hoy > fechaFin) {
      return { estado: 'Finalizada', color: '#4caf50', icon: '✅' };
    }

    // Si está dentro del rango de fechas
    if (hoy >= fechaInicio && hoy <= fechaFin) {
      return { estado: 'En proceso', color: '#2196f3', icon: '⏳' };
    }

    // Si fue reprogramada previamente y aún es futura
    if (evento.estado === 'reprogramada') {
      return { estado: 'Reprogramada', color: '#9e9e9e', icon: '🔄' };
    }

    // Si es futura
    return { estado: 'Programada', color: '#ff9800', icon: '📋' };
  };

  const cargarEventos = async () => {
    try {
      setLoading(true);
      const data = await apiService.obtenerEventos();
      
      // Convertir eventos de la BD al formato de FullCalendar con end inclusivo
      const eventosFormateados = (data || []).map(evento => {
        const estadoInfo = calcularEstado(evento);
        const fInicio = String(evento.fecha_inicio).split('T')[0];
        const fFin = String(evento.fecha_fin).split('T')[0];

        return {
          id: evento.id.toString(),
          title: `${estadoInfo.icon} ${[evento.operador, evento.auditor, evento.lugar].filter(Boolean).join(' - ')}`,
          start: fInicio,
          end: sumarUnDiaString(fFin),
          allDay: true,
          backgroundColor: estadoInfo.color,
          borderColor: estadoInfo.color,
          extendedProps: {
            id: evento.id,
            operador: evento.operador,
            numero_operador: evento.numero_operador,
            fecha_inicio: fInicio,
            fecha_fin: fFin,
            dias_inspeccion: evento.dias_inspeccion,
            auditor: evento.auditor,
            norma: evento.norma,
            alcance: evento.alcance,
            tipo: evento.tipo,
            modalidad: evento.modalidad,
            cultivo_producto: evento.cultivo_producto,
            lugar: evento.lugar,
            persona_contacto: evento.persona_contacto,
            estadoDb: evento.estado,
            estadoCalculado: estadoInfo.estado,
          },
        };
      });
        
      setEvents(eventosFormateados);
    } catch (error) {
      console.error('Error:', error);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (clickInfo) => {
    setSelectedEvent(clickInfo.event);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedEvent(null);
  };

  const handleOpenReprogramarDialog = () => {
    if (selectedEvent) {
      const props = selectedEvent.extendedProps;
      const fechaInicio = props.fecha_inicio || '';
      const fechaFin = props.fecha_fin || fechaInicio;
      
      setNuevaFechaInicio(fechaInicio);
      setNuevosDias(contarDias(fechaInicio, fechaFin));
      setOpenReprogramarDialog(true);
    }
  };

  const handleCloseReprogramarDialog = () => {
    setOpenReprogramarDialog(false);
    setNuevaFechaInicio('');
    setNuevosDias(1);
  };

  const handleConfirmarReprogramacion = async () => {
    try {
      if (!nuevaFechaInicio || !nuevaFechaFin) {
        alert('Completa la fecha de inicio y el número de días');
        return;
      }

      const response = await apiService.reprogramarInspeccion(
        selectedEvent.extendedProps.id,
        nuevaFechaInicio,
        nuevaFechaFin,
        parseInt(nuevosDias, 10)
      );

      if (response.mensaje) {
        alert('Inspección reprogramada exitosamente');
        handleCloseReprogramarDialog();
        handleCloseDialog();
        await cargarEventos();
        // Mostrar el mes al que se movió la inspección
        calendarRef.current?.getApi().gotoDate(nuevaFechaInicio);
      }
    } catch (error) {
      console.error('Error:', error);
      alert(`Error al reprogramar la inspección: ${error.message}`);
    }
  };

  const handleDescargarImagen = async () => {
    setDescargando(true);
    setError(null);
    try {
      const titulo = calendarRef.current.getApi().view.title;
      const nombre = `Calendario_${titulo}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_');
      // Sin los botones de navegación, que no sirven en una imagen
      await descargarElementoComoImagen(capturaRef.current, nombre, (el) => el.classList?.contains('fc-button'));
    } catch (err) {
      setError(`No se pudo descargar la imagen: ${err.message}`);
    } finally {
      setDescargando(false);
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '';
    const partes = String(fecha).split('T')[0].split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return String(fecha);
  };

  const obtenerColorEstado = (estado) => {
    switch (estado) {
      case 'Programada':
        return 'warning';
      case 'En proceso':
        return 'info';
      case 'Finalizada':
        return 'success';
      case 'Reprogramada':
        return 'default';
      default:
        return 'default';
    }
  };

  // Solo en la primera carga: si se desmonta después, el calendario vuelve al mes actual
  if (loading && events.length === 0) {
    return (
      <Card>
        <CardContent sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title="📅 Calendario de Inspecciones"
          action={
            <Button
              variant="contained"
              onClick={handleDescargarImagen}
              disabled={descargando}
              startIcon={descargando ? <CircularProgress size={16} /> : <ImageIcon />}
            >
              {descargando ? 'Generando...' : 'Descargar como imagen'}
            </Button>
          }
        />
        <CardContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          
          <Box
            ref={capturaRef}
            sx={{
              p: 1,
              // Nombres completos en varias líneas, para que se lean en la imagen
              '& .fc-daygrid-event .fc-event-title': { whiteSpace: 'normal', overflow: 'visible' },
            }}
          >
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay',
            }}
            events={events}
            eventClick={handleEventClick}
            height="auto"
            locale="es"
          />
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1.5 }}>
            {LEYENDA.map(({ estado, color }) => (
              <Box key={estado} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 13 }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '2px', backgroundColor: color }} />
                {estado}
              </Box>
            ))}
          </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Dialog con detalles del evento */}
      {selectedEvent && (
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>📋 Detalles de Inspección</span>
            <Button onClick={handleCloseDialog} size="small">
              <CloseIcon />
            </Button>
          </DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Estado
                  </Typography>
                  <Chip 
                    label={selectedEvent.extendedProps.estadoCalculado} 
                    color={obtenerColorEstado(selectedEvent.extendedProps.estadoCalculado)}
                    sx={{ fontWeight: 'bold' }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Operador
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {selectedEvent.extendedProps.operador}
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Número de Operador
                  </Typography>
                  <Typography variant="body2">
                    {selectedEvent.extendedProps.numero_operador}
                  </Typography>
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Fecha Inicio
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {formatearFecha(selectedEvent.extendedProps.fecha_inicio)}
                  </Typography>
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Fecha Fin
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {formatearFecha(selectedEvent.extendedProps.fecha_fin)}
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Días de Inspección
                  </Typography>
                  <Typography variant="body2">
                    {selectedEvent.extendedProps.dias_inspeccion}
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Auditor
                  </Typography>
                  <Chip label={selectedEvent.extendedProps.auditor} color="primary" variant="outlined" />
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Norma
                  </Typography>
                  <Chip label={selectedEvent.extendedProps.norma} size="small" />
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Alcance
                  </Typography>
                  <Chip label={selectedEvent.extendedProps.alcance} size="small" />
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Tipo
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                    {selectedEvent.extendedProps.tipo || 'N/A'}
                  </Typography>
                </Grid>

                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Modalidad
                  </Typography>
                  <Chip label={selectedEvent.extendedProps.modalidad} size="small" />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Cultivo/Producto
                  </Typography>
                  <Typography variant="body2">
                    {selectedEvent.extendedProps.cultivo_producto}
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Lugar
                  </Typography>
                  <Typography variant="body2">
                    {selectedEvent.extendedProps.lugar}
                  </Typography>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">
                    Persona de Contacto
                  </Typography>
                  <Typography variant="body2">
                    {selectedEvent.extendedProps.persona_contacto || 'N/A'}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Button 
                    variant="outlined" 
                    color="primary" 
                    fullWidth
                    onClick={() => setOpenMasDetalles(true)}
                  >
                    📋 Más detalles
                  </Button>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Button 
                    variant="contained" 
                    color="secondary" 
                    fullWidth
                    onClick={handleOpenReprogramarDialog}
                  >
                    🔄 Reprogramar Inspección
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
        </Dialog>
      )}

      {/* Drawer lateral derecho con todos los detalles */}
      <Drawer
        anchor="right"
        open={openMasDetalles}
        onClose={() => setOpenMasDetalles(false)}
        sx={{ zIndex: 1400 }}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 3 } }}
      >
        {selectedEvent && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">📋 Detalles Completos</Typography>
              <Button onClick={() => setOpenMasDetalles(false)} size="small">
                <CloseIcon />
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {[
                ['Operador', selectedEvent.extendedProps.operador],
                ['Número de Operador', selectedEvent.extendedProps.numero_operador],
                ['Estado', selectedEvent.extendedProps.estado || 'Programada'],
                ['Fecha Inicio', selectedEvent.start ? selectedEvent.start.toLocaleDateString('es-ES') : 'N/A'],
                ['Fecha Fin', selectedEvent.extendedProps.fecha_fin ? parsearFechaLocal(selectedEvent.extendedProps.fecha_fin).toLocaleDateString('es-ES') : (selectedEvent.start ? selectedEvent.start.toLocaleDateString('es-ES') : 'N/A')],
                ['Días de Inspección', selectedEvent.extendedProps.dias_inspeccion],
                ['Auditor', selectedEvent.extendedProps.auditor],
                ['Norma', selectedEvent.extendedProps.norma],
                ['Alcance', selectedEvent.extendedProps.alcance],
                ['Tipo', selectedEvent.extendedProps.tipo],
                ['Modalidad', selectedEvent.extendedProps.modalidad],
                ['Cultivo / Producto', selectedEvent.extendedProps.cultivo_producto],
                ['Lugar', selectedEvent.extendedProps.lugar],
                ['Persona de Contacto', selectedEvent.extendedProps.persona_contacto],
                ['Análisis', selectedEvent.extendedProps.analisis],
                ['Viáticos', selectedEvent.extendedProps.viaticos],
                ['Indicaciones', selectedEvent.extendedProps.indicaciones],
                ['Descripción', selectedEvent.extendedProps.descripcion],
              ].map(([label, val]) => (
                <Grid item xs={12} sm={6} key={label}>
                  <Typography variant="caption" color="textSecondary" display="block">
                    {label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: 'pre-wrap' }}>
                    {val || 'N/A'}
                  </Typography>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Drawer>

      {/* Dialog para reprogramar */}
      <Dialog open={openReprogramarDialog} onClose={handleCloseReprogramarDialog} maxWidth="sm" fullWidth>
        <DialogTitle>🔄 Reprogramar Inspección</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 2 }}>
              Datos del Inspector
            </Typography>
            <Box
              sx={{
                p: 2,
                backgroundColor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f8fafc',
                border: (theme) => `1px solid ${theme.palette.divider}`,
                borderRadius: 1,
                mb: 3,
              }}
            >
              <Typography variant="body2"><strong>Operador:</strong> {selectedEvent?.extendedProps.operador}</Typography>
              <Typography variant="body2"><strong>Auditor:</strong> {selectedEvent?.extendedProps.auditor}</Typography>
              <Typography variant="body2"><strong>Norma:</strong> {selectedEvent?.extendedProps.norma}</Typography>
            </Box>

            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
              Nueva Fecha de Inicio
            </Typography>
            <TextField
              type="date"
              value={nuevaFechaInicio}
              onChange={(e) => setNuevaFechaInicio(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
              InputLabelProps={{ shrink: true }}
            />

            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
              Número de Días
            </Typography>
            <TextField
              type="number"
              value={nuevosDias}
              onChange={(e) => setNuevosDias(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
              inputProps={{ min: 1, 'aria-label': 'Número de días' }}
            />

            <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
              Nueva Fecha de Fin (se calcula sola)
            </Typography>
            <TextField
              type="date"
              value={nuevaFechaFin}
              fullWidth
              disabled
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <Box sx={{ p: 2, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button variant="outlined" onClick={handleCloseReprogramarDialog}>
            ❌ Cancelar
          </Button>
          <Button variant="contained" color="secondary" onClick={handleConfirmarReprogramacion}>
            ✅ Guardar Reprogramación
          </Button>
        </Box>
      </Dialog>
    </>
  );
};

export default Calendar;
