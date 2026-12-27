const { supabase, ejecutar, obtenerTodo, responderError } = require('../config/supabase');
const { enviarCorreo } = require('../utils/nodemailer');

const guardarCorreo = ({ destinatario, asunto, contenido, productor, contenido_html, imagen_base64, modo_envio }) =>
  ejecutar(supabase
    .from('correos')
    .insert({
      destinatario,
      asunto,
      productor,
      contenido,
      contenido_html: contenido_html || null,
      imagen_base64: imagen_base64 || null,
      modo_envio: modo_envio || 'html',
    })
    .select('id')
    .single());

const enviarCorreoController = async (req, res) => {
  const { destinatario, asunto, contenido, productor } = req.body;

  try {
    if (!destinatario || !asunto || !contenido) {
      return res.status(400).json({ error: 'Falta información requerida' });
    }

    const { id } = await guardarCorreo(req.body);
    res.status(201).json({ mensaje: 'Correo registrado exitosamente', id, destinatario, productor });
  } catch (error) {
    responderError(res, error);
  }
};

const enviarCorreoAutomaticamente = async (req, res) => {
  const { destinatario, asunto, contenido, productor, contenido_html, imagen_base64, modo_envio } = req.body;

  try {
    if (!destinatario || !asunto || !contenido) {
      return res.status(400).json({ error: 'Falta información requerida' });
    }

    const { id } = await guardarCorreo(req.body);

    try {
      // Si hay imagen y el modo es 'imagen', enviar la imagen; si no, enviar HTML
      const usarImagen = modo_envio === 'imagen' && imagen_base64;
      await enviarCorreo(
        destinatario, asunto,
        contenido_html || contenido,
        usarImagen ? imagen_base64 : null
      );

      res.status(201).json({
        mensaje: '✅ Correo enviado exitosamente',
        id,
        destinatario,
        productor,
        enviado: true,
        modo: modo_envio || 'html',
      });
    } catch (sendError) {
      console.error('Error enviando con SendGrid:', sendError);
      res.status(207).json({
        mensaje: '⚠️ Correo guardado pero no se pudo enviar por email',
        id,
        destinatario,
        productor,
        enviado: false,
        error: sendError.message,
      });
    }
  } catch (error) {
    responderError(res, error);
  }
};

// Lista del historial. No incluye el contenido ni el afiche, que pesan mucho:
// se piden con obtenerCorreo al abrir uno.
const obtenerCorreosEnviados = async (req, res) => {
  try {
    res.json(await obtenerTodo(() => supabase
      .from('correos')
      .select('id, destinatario, asunto, productor, fecha_envio, modo_envio')
      .order('fecha_envio', { ascending: false })
      .order('id', { ascending: false })));
  } catch (error) {
    responderError(res, error);
  }
};

const obtenerCorreo = async (req, res) => {
  try {
    const correo = await ejecutar(supabase
      .from('correos')
      .select('id, destinatario, asunto, contenido, contenido_html, productor, fecha_envio, imagen_base64, modo_envio')
      .eq('id', req.params.id)
      .maybeSingle());

    if (!correo) return res.status(404).json({ error: 'Correo no encontrado' });
    res.json(correo);
  } catch (error) {
    responderError(res, error);
  }
};

// Obtener firma empresa
const obtenerFirma = async (req, res) => {
  try {
    res.json(await ejecutar(supabase.from('firma_empresa').select('*').maybeSingle()));
  } catch (error) {
    responderError(res, error);
  }
};

// Actualizar/crear firma empresa (hay una sola, con id 1)
const actualizarFirma = async (req, res) => {
  try {
    const { nombre, cargo, contenido_html, imagen_base64, nombre_imagen, empresa_nombre, telefono, email, web } = req.body;
    const { id } = await ejecutar(supabase
      .from('firma_empresa')
      .upsert({ id: 1, nombre, cargo, contenido_html, imagen_base64, nombre_imagen, empresa_nombre, telefono, email, web })
      .select('id')
      .single());
    res.json({ mensaje: 'Firma guardada exitosamente', id });
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = { enviarCorreoController, enviarCorreoAutomaticamente, obtenerCorreosEnviados, obtenerCorreo, obtenerFirma, actualizarFirma };
