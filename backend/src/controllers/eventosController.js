const { supabase } = require('../config/supabase');

// Crear evento de inspección
const crearEventoInspeccion = async (req, res) => {
  const {
    titulo,
    operador,
    numero_operador,
    fecha_inicio,
    fecha_fin,
    dias_inspeccion,
    auditor,
    norma,
    alcance,
    tipo,
    modalidad,
    cultivo_producto,
    lugar,
    persona_contacto,
    estado,
    descripcion
  } = req.body;

  try {
    if (!fecha_inicio || !fecha_fin) {
      return res.status(400).json({ error: 'Falta fecha_inicio y fecha_fin' });
    }

    const eventoTitulo = titulo || `Auditoría - ${operador || 'Sin especificar'}`;

    const { data: evento, error } = await supabase
      .from('eventos_inspecciones')
      .insert([{
        titulo: eventoTitulo,
        operador: operador || '',
        numero_operador: numero_operador || '',
        fecha_inicio,
        fecha_fin,
        dias_inspeccion: dias_inspeccion || 1,
        auditor: auditor || '',
        norma: norma || '',
        alcance: alcance || '',
        tipo: tipo || '',
        modalidad: modalidad || '',
        cultivo_producto: cultivo_producto || '',
        lugar: lugar || '',
        persona_contacto: persona_contacto || '',
        estado: estado || 'Programada',
        descripcion: descripcion || ''
      }])
      .select('*')
      .single();

    if (error) throw error;

    res.status(201).json({
      mensaje: 'Evento de inspección creado exitosamente',
      evento,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};

const {
  obtenerEventosInspecciones,
  obtenerInspeccionesPorMes,
  reprogramarInspeccion,
} = require('./emailController');

module.exports = {
  crearEventoInspeccion,
  crearPlanificacion: crearEventoInspeccion,
  obtenerEventosInspecciones,
  obtenerInspeccionesPorMes,
  reprogramarInspeccion,
};
