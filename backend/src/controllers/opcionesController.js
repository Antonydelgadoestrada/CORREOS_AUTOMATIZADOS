const supabase = require('../config/supabase');
const { leerContactos, guardarContacto } = require('../config/contactosAuditores');

// Obtener todas las opciones
const obtenerOpciones = async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('opciones')
      .select('id, categoria, valor')
      .order('categoria', { ascending: true })
      .order('id', { ascending: true });

    if (error) throw error;

    const opciones = {};
    rows.forEach(row => {
      if (!opciones[row.categoria]) {
        opciones[row.categoria] = [];
      }
      opciones[row.categoria].push(row.valor);
    });

    res.json(opciones);
  } catch (error) {
    console.error('Error obteniendo opciones:', error);
    res.status(500).json({ error: 'Error obteniendo opciones' });
  }
};

// Agregar nueva opción
const agregarOpcion = async (req, res) => {
  try {
    const { categoria, opcion } = req.body;

    if (!categoria || !categoria.trim()) {
      return res.status(400).json({ error: 'La categoría es requerida' });
    }

    if (!opcion || !opcion.trim()) {
      return res.status(400).json({ error: 'La opción no puede estar vacía' });
    }

    const categoriaLimpia = categoria.trim();
    const opcionLimpia = opcion.trim();

    const { data: existente, error: errCheck } = await supabase
      .from('opciones')
      .select('id')
      .ilike('categoria', categoriaLimpia)
      .ilike('valor', opcionLimpia)
      .limit(1);

    if (errCheck) throw errCheck;

    if (existente && existente.length > 0) {
      return res.status(400).json({ error: 'La opción ya existe' });
    }

    const { error: errInsert } = await supabase
      .from('opciones')
      .insert([{ categoria: categoriaLimpia, valor: opcionLimpia }]);

    if (errInsert) throw errInsert;

    res.json({ success: true, message: `Opción "${opcionLimpia}" agregada a ${categoriaLimpia}` });
  } catch (error) {
    console.error('Error agregando opción:', error);
    res.status(500).json({ error: 'Error agregando opción' });
  }
};

// Eliminar opción
const eliminarOpcion = async (req, res) => {
  try {
    const { categoria, opcion } = req.body;

    if (!categoria || !opcion) {
      return res.status(400).json({ error: 'Categoría y opción son requeridas' });
    }

    const { error } = await supabase
      .from('opciones')
      .delete()
      .eq('categoria', categoria)
      .eq('valor', opcion);

    if (error) throw error;

    res.json({ success: true, message: `Opción "${opcion}" eliminada` });
  } catch (error) {
    console.error('Error eliminando opción:', error);
    res.status(500).json({ error: 'Error eliminando opción' });
  }
};

// Teléfono y correo de los auditores
const obtenerContactosAuditores = (req, res) => {
  try {
    res.json(leerContactos());
  } catch (error) {
    console.error('Error obteniendo contactos:', error);
    res.status(500).json({ error: 'Error obteniendo los contactos de los auditores' });
  }
};

const actualizarContactoAuditor = (req, res) => {
  try {
    const { nombre, telefono, email } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre del auditor es requerido' });
    }
    res.json(guardarContacto(nombre.trim(), { telefono, email }));
  } catch (error) {
    console.error('Error guardando contacto:', error);
    res.status(500).json({ error: 'Error guardando el contacto del auditor' });
  }
};

module.exports = { obtenerOpciones, agregarOpcion, eliminarOpcion, obtenerContactosAuditores, actualizarContactoAuditor };
