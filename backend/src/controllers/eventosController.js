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

    // 5. Guardar normas y líneas si vienen en req.body.normas
    const normas = Array.isArray(req.body.normas) ? req.body.normas : [];
    for (let i = 0; i < normas.length; i++) {
      const n = normas[i];
      if (!n.norma) continue;
      const { data: normaRow } = await supabase
        .from('normas')
        .select('id')
        .ilike('nombre', n.norma.trim())
        .limit(1)
        .maybeSingle();
      if (!normaRow) continue;

      const { data: inspNorma, error: errIN } = await supabase
        .from('inspeccion_normas')
        .insert([{ inspeccion_id: evento.id, norma_id: normaRow.id, orden: i }])
        .select('id')
        .single();
      if (errIN || !inspNorma) continue;

      const lineas = Array.isArray(n.lineas) ? n.lineas : [];
      for (let j = 0; j < lineas.length; j++) {
        const l = lineas[j];
        let alcanceId = null;
        if (l.alcance) {
          const { data: alc } = await supabase.from('alcances').select('id').ilike('nombre', l.alcance.trim()).limit(1).maybeSingle();
          if (alc) alcanceId = alc.id;
        }
        let tipoId = null;
        if (l.tipo) {
          const { data: tv } = await supabase.from('tipos_visita').select('id').ilike('nombre', l.tipo.trim()).limit(1).maybeSingle();
          if (tv) tipoId = tv.id;
        }
        let tipoAdicId = null;
        if (l.segundoTipo) {
          const { data: tva } = await supabase.from('tipos_visita').select('id').ilike('nombre', l.segundoTipo.trim()).limit(1).maybeSingle();
          if (tva) tipoAdicId = tva.id;
        }
        await supabase.from('inspeccion_norma_lineas').insert([{
          inspeccion_norma_id: inspNorma.id,
          alcance_id: alcanceId,
          tipo_visita_id: tipoId,
          numero_visitas: l.visitas ? parseInt(l.visitas, 10) : null,
          tipo_visita_adicional_id: tipoAdicId,
          orden: j,
        }]);
      }
    }

    // 6. Guardar correos asociados si vienen en req.body.correos
    const correos = Array.isArray(req.body.correos) ? req.body.correos : [];
    for (const c of correos) {
      if (!c.destinatario || !c.asunto || !c.contenido) continue;
      await supabase.from('correos').insert([{
        inspeccion_id: evento.id,
        productor: c.productor || nombreOp,
        destinatario: c.destinatario,
        asunto: c.asunto,
        contenido: c.contenido,
        contenido_html: c.contenido_html || null,
        imagen_base64: c.imagen_base64 || null,
        modo_envio: c.modo_envio || 'html',
      }]);
    }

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
