import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  TextField,
  Button,
  Box,
  Alert,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { apiService } from '../utils/apiService';
import ConfigurarFirma from './ConfigurarFirma';

const TabPanel = ({ children, value, index }) => {
  return (
    <div hidden={value !== index} style={{ width: '100%' }}>
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
};

const AdminOpciones = () => {
  const [tabValue, setTabValue] = useState(0);
  const [opciones, setOpciones] = useState({});
  const [selectedCategoria, setSelectedCategoria] = useState('Norma base');
  const [nuevaOpcion, setNuevaOpcion] = useState('');
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('success');

  const [contactos, setContactos] = useState({});
  const [contacto, setContacto] = useState({ nombre: '', telefono: '', email: '' });

  // Cada norma tiene su propia lista de alcances; GLOBALG.A.P. tiene además sus tipos de visita
  const categorias = [
    'Norma base',
    ...(opciones['Norma base'] || []).map((norma) => `Alcance ${norma}`),
    'Tipo de visita',
    'Tipo de visita GLOBALG.A.P.',
    'Alcance',
    'Modalidad',
    'Auditor',
  ];
  const nombreCategoria = (cat) => ({ 'Norma base': 'Normas', Alcance: 'Alcance general' }[cat] || cat);

  // Cargar opciones al montar
  useEffect(() => {
    cargarOpciones();
  }, []);

  const cargarOpciones = async () => {
    try {
      const data = await apiService.obtenerOpciones();
      setOpciones(data);
      setContactos((await apiService.obtenerContactosAuditores()) || {});
    } catch (error) {
      console.error('Error cargando opciones:', error);
      setMessageType('error');
      setMessage(`❌ No se pudieron cargar las opciones: ${error.message}`);
    }
  };

  const guardarContacto = async () => {
    try {
      setContactos(await apiService.actualizarContactoAuditor(contacto));
      setMessageType('success');
      setMessage(`✅ Contacto de ${contacto.nombre} guardado`);
    } catch (error) {
      setMessageType('error');
      setMessage(`❌ ${error.message}`);
    }
  };

  const agregarOpcion = async () => {
    // Validar que la opción no esté vacía o solo espacios
    if (!nuevaOpcion || !nuevaOpcion.trim()) {
      setMessageType('error');
      setMessage('❌ La opción no puede estar vacía');
      return;
    }

    // Validar que no sea muy corta
    if (nuevaOpcion.trim().length < 2) {
      setMessageType('error');
      setMessage('❌ La opción debe tener al menos 2 caracteres');
      return;
    }

    // Validar que no sea duplicada
    if (opciones[selectedCategoria]?.includes(nuevaOpcion.trim())) {
      setMessageType('error');
      setMessage('❌ Esta opción ya existe');
      return;
    }

    try {
      const opcionGuardada = nuevaOpcion.trim();
      await apiService.agregarOpcion(selectedCategoria, opcionGuardada);
      
      // Recargar opciones desde BD
      await cargarOpciones();
      
      setMessageType('success');
      setMessage(`✅ Opción "${opcionGuardada}" agregada a ${selectedCategoria}`);
      setNuevaOpcion('');
    } catch (error) {
      console.error('Error:', error);
      setMessageType('error');
      setMessage(`❌ ${error.message || 'Error de conexión'}`);
    }
  };

  const eliminarOpcion = async (categoria, opcion) => {
    try {
      await apiService.eliminarOpcion(categoria, opcion);
      
      // Recargar opciones desde BD
      await cargarOpciones();
      
      setMessageType('success');
      setMessage(`✅ Opción "${opcion}" eliminada`);
    } catch (error) {
      console.error('Error:', error);
      setMessageType('error');
      setMessage('❌ Error al eliminar la opción');
    }
  };

  return (
    <Card sx={{ maxWidth: 1000, margin: '2rem auto' }}>
      <CardHeader 
        title="⚙️ Configuración" 
        sx={{ pb: 0 }}
      />
      
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab label="📋 Opciones de Desplegables" />
          <Tab label="🖊️ Firma de Empresa" />
        </Tabs>
      </Box>

      <CardContent>
        {/* TAB 1: OPCIONES */}
        <TabPanel value={tabValue} index={0}>
          {message && <Alert severity={messageType} sx={{ mb: 2 }}>{message}</Alert>}

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Selecciona Categoría</InputLabel>
            <Select
              value={selectedCategoria}
              label="Selecciona Categoría"
              onChange={(e) => setSelectedCategoria(e.target.value)}
            >
              {categorias.map(cat => (
                <MenuItem key={cat} value={cat}>{nombreCategoria(cat)}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                label="Nueva opción"
                value={nuevaOpcion}
                onChange={(e) => setNuevaOpcion(e.target.value)}
                placeholder="Ej: Nueva Norma"
                fullWidth
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    agregarOpcion();
                  }
                }}
              />
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={agregarOpcion}
                sx={{ whiteSpace: 'nowrap' }}
              >
                Agregar
              </Button>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {opciones[selectedCategoria]?.map((opcion, idx) => (
                <Chip
                  key={idx}
                  label={opcion}
                  onDelete={() => eliminarOpcion(selectedCategoria, opcion)}
                  color="primary"
                  variant="outlined"
                />
              ))}
            </Box>
          </Box>

          {selectedCategoria === 'Auditor' && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Teléfono y correo del auditor (salen en la planificación externa)
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <FormControl sx={{ minWidth: 280, flexGrow: 1 }}>
                  <InputLabel>Auditor</InputLabel>
                  <Select
                    value={contacto.nombre}
                    label="Auditor"
                    onChange={(e) => setContacto({ telefono: '', email: '', ...contactos[e.target.value], nombre: e.target.value })}
                  >
                    {(opciones.Auditor || []).map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Teléfono" value={contacto.telefono} onChange={(e) => setContacto({ ...contacto, telefono: e.target.value })} />
                <TextField label="Correo" value={contacto.email} onChange={(e) => setContacto({ ...contacto, email: e.target.value })} />
                <Button variant="contained" onClick={guardarContacto} disabled={!contacto.nombre}>Guardar</Button>
              </Box>
            </Box>
          )}

          <Alert severity="info">
            <strong>💡 Cómo usar:</strong>
            <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
              <li>Selecciona una categoría (Normas, Alcance NOP, Auditor, etc.)</li>
              <li>Escribe una nueva opción y presiona Enter o haz clic en "Agregar"</li>
              <li>Haz clic en el chip (X) para eliminar una opción</li>
              <li>Los cambios se guardan automáticamente en la base de datos</li>
            </ul>
          </Alert>
        </TabPanel>

        {/* TAB 2: FIRMA */}
        <TabPanel value={tabValue} index={1}>
          <ConfigurarFirma />
        </TabPanel>
      </CardContent>
    </Card>
  );
};

export default AdminOpciones;
