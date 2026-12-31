const { supabase } = require('../config/supabase');

// Crear evento de inspección / planificación
const crearEventoInspeccion = async (req, res) => {
  const src = req.body.inspeccion ? req.body.inspeccion : req.body;
  const {
    operador,
    numero_operador,
    fecha_inicio,
    dias_inspeccion,
    auditor,
    modalidad,
    cultivo_producto,
    lugar,
    persona_contacto,
    analisis,
    viaticos,
    indicaciones,
    estado,
  } = src;

  try {
    if (!fecha_inicio) {
      return res.status(400).json({ error: 'Falta fecha_inicio' });
    }

    // 1. Buscar o crear operador
    let operadorId = null;
    const nombreOp = (operador || 'Sin especificar').trim();
    const { data: opExistente } = await supabase
      .from('operadores')
      .select('id')
      .ilike('nombre', nombreOp)
      .limit(1)
      .maybeSingle();

    if (opExistente) {
      operadorId = opExistente.id;
    } else {
      const { data: opNuevo, error: errOp } = await supabase
        .from('operadores')
        .insert([{ nombre: nombreOp, numero_operador: numero_operador || null }])
        .select('id')
        .single();
      if (errOp) throw errOp;
      operadorId = opNuevo.id;
    }

    // 2. Buscar auditor_id si viene auditor
    let auditorId = null;
    if (auditor && auditor.trim()) {
      const { data: aud } = await supabase
        .from('auditores')
        .select('id')
        .ilike('nombre', auditor.trim())
        .limit(1)
        .maybeSingle();
      if (aud) auditorId = aud.id;
    }

    // 3. Buscar modalidad_id si viene modalidad
    let modalidadId = null;
    if (modalidad && modalidad.trim()) {
      const { data: mod } = await supabase
        .from('modalidades')
        .select('id')
        .ilike('nombre', modalidad.trim())
        .limit(1)
        .maybeSingle();
      if (mod) modalidadId = mod.id;
    }

    // 4. Insertar en inspecciones
    const { data: evento, error } = await supabase
      .from('inspecciones')
      .insert([{
        operador_id: operadorId,
        auditor_id: auditorId,
        modalidad_id: modalidadId,
        fecha_inicio,
        dias_inspeccion: parseInt(dias_inspeccion, 10) || 1,
        estado: (estado || 'programada').toLowerCase(),
        cultivo_producto: cultivo_producto || null,
        lugar: lugar || null,
        persona_contacto: persona_contacto || null,
        analisis: analisis || null,
        viaticos: viaticos || null,
        indicaciones: indicaciones || null,
      }])
      .select('*')
      .single();

    if (error) throw error;

    res.status(201).json({
      mensaje: 'Planificación registrada exitosamente',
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
