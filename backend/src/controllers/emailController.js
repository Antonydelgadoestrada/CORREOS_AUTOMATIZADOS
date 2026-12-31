const supabase = require('../config/supabase');
const { enviarCorreo } = require('../utils/nodemailer');

const enviarCorreoController = async (req, res) => {
  const { destinatario, asunto, contenido, productor, contenido_html, imagen_base64, modo_envio } = req.body;

  try {
    if (!destinatario || !asunto || !contenido) {
      return res.status(400).json({ error: 'Falta información requerida' });
    }

    const { data, error } = await supabase
      .from('correos_enviados')
      .insert([{
        destinatario,
        asunto,
        productor,
        contenido,
        contenido_html: contenido_html || null,
        imagen_base64: imagen_base64 || null,
        modo_envio: modo_envio || 'html',
      }])
      .select('id')
      .single();

    if (error) throw error;

    res.status(201).json({
      mensaje: 'Correo registrado exitosamente',
      id: data.id,
      destinatario,
      productor,
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};

const enviarCorreoAutomaticamente = async (req, res) => {
  const { destinatario, asunto, contenido, productor, contenido_html, imagen_base64, modo_envio } = req.body;

  try {
    if (!destinatario || !asunto || !contenido) {
      return res.status(400).json({ error: 'Falta información requerida' });
    }

    const { data, error } = await supabase
      .from('correos_enviados')
      .insert([{
        destinatario,
        asunto,
        productor,
        contenido,
        contenido_html: contenido_html || null,
        imagen_base64: imagen_base64 || null,
        modo_envio: modo_envio || 'html',
      }])
      .select('id')
      .single();

    if (error) throw error;

    try {
      const usarImagen = modo_envio === 'imagen' && imagen_base64;
      await enviarCorreo(
        destinatario,
        asunto,
        contenido_html || contenido,
        usarImagen ? imagen_base64 : null
      );

      res.status(201).json({
        mensaje: '✅ Correo enviado exitosamente',
        id: data.id,
        destinatario,
        productor,
        enviado: true,
        modo: modo_envio || 'html',
      });
    } catch (sendError) {
      console.error('Error enviando con SendGrid:', sendError);
      res.status(207).json({
        mensaje: '⚠️ Correo guardado pero no se pudo enviar por email',
        id: data.id,
        destinatario,
        productor,
        enviado: false,
        error: sendError.message,
      });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Obtener todos los correos enviados
const obtenerCorreosEnviados = async (req, res) => {
  try {
    const { data: correos, error } = await supabase
      .from('correos_enviados')
      .select('id, destinatario, asunto, contenido, contenido_html, productor, fecha_envio, imagen_base64, modo_envio')
      .order('fecha_envio', { ascending: false });

    if (error) throw error;
    res.json(correos);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error obteniendo correos' });
  }
};

// Obtener un correo por ID
const obtenerCorreo = async (req, res) => {
  try {
    const { id } = req.params;
    const { data: correo, error } = await supabase
      .from('correos_enviados')
      .select('id, destinatario, asunto, contenido, contenido_html, productor, fecha_envio, imagen_base64, modo_envio')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!correo) return res.status(404).json({ error: 'Correo no encontrado' });
    res.json(correo);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error obteniendo correo' });
  }
};

// Obtener eventos de inspecciones para el calendario
const obtenerEventosInspecciones = async (req, res) => {
  try {
    const { data: eventos, error } = await supabase
      .from('eventos_inspecciones')
      .select('id, titulo, operador, numero_operador, fecha_inicio, fecha_fin, dias_inspeccion, auditor, norma, alcance, tipo, modalidad, cultivo_producto, lugar, persona_contacto, estado, descripcion, creado_en')
      .order('fecha_inicio', { ascending: false });

    if (error) throw error;
    res.json(eventos);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error obteniendo eventos' });
  }
};

// Obtener inspecciones de un mes específico (para reporte)
const obtenerInspeccionesPorMes = async (req, res) => {
  try {
    const { anio, mes } = req.query;

    if (!anio || !mes) {
      return res.status(400).json({ error: 'Año y mes requeridos' });
    }

    const anioNum = parseInt(anio, 10);
    const mesNum = parseInt(mes, 10);
    const inicioMes = `${String(anioNum).padStart(4, '0')}-${String(mesNum).padStart(2, '0')}-01T00:00:00`;
    const siguienteMes = mesNum === 12 ? 1 : mesNum + 1;
    const siguienteAnio = mesNum === 12 ? anioNum + 1 : anioNum;
    const finMes = `${String(siguienteAnio).padStart(4, '0')}-${String(siguienteMes).padStart(2, '0')}-01T00:00:00`;

    const { data: inspecciones, error } = await supabase
      .from('eventos_inspecciones')
      .select('id, titulo, operador, numero_operador, fecha_inicio, fecha_fin, dias_inspeccion, auditor, norma, alcance, tipo, modalidad, cultivo_producto, lugar, persona_contacto, estado, descripcion, creado_en')
      .gte('fecha_inicio', inicioMes)
      .lt('fecha_inicio', finMes)
      .order('fecha_inicio', { ascending: true });

    if (error) throw error;
    res.json(inspecciones);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error obteniendo inspecciones por mes' });
  }
};

// Reprogramar una inspección
const reprogramarInspeccion = async (req, res) => {
  try {
    const { id, fecha_inicio, fecha_fin, dias_inspeccion } = req.body;

    if (!id || !fecha_inicio || !fecha_fin) {
      return res.status(400).json({ error: 'ID, fecha_inicio y fecha_fin son requeridos' });
    }

    const updates = {
      fecha_inicio,
      fecha_fin,
      estado: 'reprogramada',
    };
    if (dias_inspeccion !== undefined && dias_inspeccion !== null) {
      updates.dias_inspeccion = dias_inspeccion;
    }

    const { data: evento, error } = await supabase
      .from('eventos_inspecciones')
      .update(updates)
      .eq('id', id)
      .select('id, titulo, fecha_inicio, fecha_fin, dias_inspeccion, estado')
      .maybeSingle();

    if (error) throw error;
    if (!evento) {
      return res.status(404).json({ error: 'Inspección no encontrada' });
    }

    res.json({
      mensaje: 'Inspección reprogramada exitosamente',
      evento
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Obtener firma empresa
const obtenerFirma = async (req, res) => {
  console.log('✅ obtenerFirma endpoint called');
  try {
    const { data: firma, error } = await supabase
      .from('firma_empresa')
      .select('id, nombre, cargo, contenido_html, imagen_base64, nombre_imagen, empresa_nombre, telefono, email, web, actualizado_en')
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    res.json(firma || null);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error obteniendo firma' });
  }
};

// Actualizar/crear firma empresa
const actualizarFirma = async (req, res) => {
  try {
    const { nombre, cargo, contenido_html, imagen_base64, nombre_imagen, empresa_nombre, telefono, email, web } = req.body;

    const { data: existente, error: errCheck } = await supabase
      .from('firma_empresa')
      .select('id')
      .limit(1)
      .maybeSingle();

    if (errCheck) throw errCheck;

    const payload = {
      nombre,
      cargo,
      contenido_html,
      imagen_base64,
      nombre_imagen,
      empresa_nombre,
      telefono,
      email,
      web,
      actualizado_en: new Date().toISOString(),
    };

    if (existente) {
      const { error } = await supabase
        .from('firma_empresa')
        .update(payload)
        .eq('id', existente.id);

      if (error) throw error;

      return res.json({
        mensaje: 'Firma actualizada exitosamente',
        id: existente.id
      });
    } else {
      const { data: creada, error } = await supabase
        .from('firma_empresa')
        .insert([payload])
        .select('id')
        .single();

      if (error) throw error;

      res.status(201).json({
        mensaje: 'Firma creada exitosamente',
        id: creada.id
      });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  enviarCorreoController,
  enviarCorreoAutomaticamente,
  obtenerCorreosEnviados,
  obtenerCorreo,
  obtenerEventosInspecciones,
  obtenerInspeccionesPorMes,
  reprogramarInspeccion,
  obtenerFirma,
  actualizarFirma
};
