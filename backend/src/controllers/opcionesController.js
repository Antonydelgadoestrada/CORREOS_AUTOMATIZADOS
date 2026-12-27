const { supabase, ejecutar, obtenerTodo, responderError } = require('../config/supabase');

// Obtener todas las opciones, agrupadas por categoría
const obtenerOpciones = async (req, res) => {
  try {
    const filas = await obtenerTodo(() => supabase
      .from('v_opciones')
      .select('categoria, valor')
      .order('categoria')
      .order('orden')
      .order('valor'));

    const opciones = {};
    filas.forEach(({ categoria, valor }) => {
      (opciones[categoria] ||= []).push(valor);
    });
    res.json(opciones);
  } catch (error) {
    responderError(res, error);
  }
};

// Agregar nueva opción
const agregarOpcion = async (req, res) => {
  try {
    const categoria = req.body.categoria?.trim();
    const opcion = req.body.opcion?.trim();
    if (!categoria) return res.status(400).json({ error: 'La categoría es requerida' });
    if (!opcion) return res.status(400).json({ error: 'La opción no puede estar vacía' });

    await ejecutar(supabase.rpc('agregar_opcion', { p_categoria: categoria, p_valor: opcion }));
    res.json({ success: true, message: `Opción "${opcion}" agregada a ${categoria}` });
  } catch (error) {
    responderError(res, error);
  }
};

// Eliminar opción
const eliminarOpcion = async (req, res) => {
  try {
    const { categoria, opcion } = req.body;
    if (!categoria || !opcion) {
      return res.status(400).json({ error: 'Categoría y opción son requeridas' });
    }

    await ejecutar(supabase.rpc('eliminar_opcion', { p_categoria: categoria, p_valor: opcion }));
    res.json({ success: true, message: `Opción "${opcion}" eliminada` });
  } catch (error) {
    responderError(res, error);
  }
};

// Teléfono y correo de los auditores, por nombre
const leerContactos = async () => {
  const auditores = await obtenerTodo(() => supabase
    .from('auditores')
    .select('nombre, telefono, email')
    .eq('activo', true)
    .order('nombre'));
  return Object.fromEntries(auditores.map(({ nombre, telefono, email }) =>
    [nombre, { telefono: telefono || '', email: email || '' }]));
};

const obtenerContactosAuditores = async (req, res) => {
  try {
    res.json(await leerContactos());
  } catch (error) {
    responderError(res, error);
  }
};

const actualizarContactoAuditor = async (req, res) => {
  try {
    const { nombre, telefono, email } = req.body;
    if (!nombre?.trim()) {
      return res.status(400).json({ error: 'El nombre del auditor es requerido' });
    }

    const actualizados = await ejecutar(supabase
      .from('auditores')
      .update({ telefono: telefono || null, email: email || null })
      .eq('nombre', nombre.trim())
      .select('id'));
    if (actualizados.length === 0) return res.status(404).json({ error: 'Auditor no encontrado' });
    res.json(await leerContactos());
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = { obtenerOpciones, agregarOpcion, eliminarOpcion, obtenerContactosAuditores, actualizarContactoAuditor };
