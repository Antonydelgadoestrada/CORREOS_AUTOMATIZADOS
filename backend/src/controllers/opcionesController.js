const fs = require('fs');
const path = require('path');
const { supabase } = require('../config/supabase');

const contactosArchivo = process.env.CONTACTOS_PATH
  || path.join(__dirname, '../../data/contactos_auditores.json');

const leerContactos = () => {
  if (!fs.existsSync(contactosArchivo)) return {};
  return JSON.parse(fs.readFileSync(contactosArchivo, 'utf8'));
};

const guardarContacto = (nombre, { telefono, email }) => {
  const contactos = leerContactos();
  contactos[nombre] = { telefono: telefono || '', email: email || '' };
  fs.mkdirSync(path.dirname(contactosArchivo), { recursive: true });
  fs.writeFileSync(contactosArchivo, JSON.stringify(contactos, null, 2), 'utf8');
  return contactos;
};

// Obtener todas las opciones
const obtenerOpciones = async (req, res) => {
  try {
    const { data: rows, error } = await supabase
      .from('v_opciones')
      .select('id, categoria, valor')
      .order('categoria', { ascending: true })
      .order('orden', { ascending: true })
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

    let tabla = null;
    let usarActivo = false;

    if (categoria === 'Auditor') {
      tabla = 'auditores';
      usarActivo = true;
    } else if (categoria === 'Modalidad') {
      tabla = 'modalidades';
      usarActivo = true;
    } else if (categoria === 'Alcance' || categoria === 'Alcance general') {
      tabla = 'alcances_generales';
      usarActivo = true;
    } else if (categoria === 'Norma base') {
      tabla = 'normas';
      usarActivo = true;
    } else if (categoria.startsWith('Tipo de visita')) {
      tabla = 'tipos_visita';
    } else if (categoria.startsWith('Alcance ')) {
      tabla = 'alcances';
    }

    if (!tabla) {
      return res.status(400).json({ error: `Categoría no soportada: ${categoria}` });
    }

    const query = usarActivo
      ? supabase.from(tabla).update({ activo: false }).eq('nombre', opcion)
      : supabase.from(tabla).delete().eq('nombre', opcion);

    const { error } = await query;
    if (error) throw error;

    res.json({ success: true, message: `Opción "${opcion}" eliminada` });
  } catch (error) {
    console.error('Error eliminando opción:', error);
    res.status(500).json({ error: 'Error eliminando opción' });
  }
};

// Teléfono y correo de los auditores
const obtenerContactosAuditores = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('auditores')
      .select('nombre, telefono, email');
    if (error) {
      return res.json(leerContactos());
    }
    const contactos = {};
    (data || []).forEach((a) => {
      contactos[a.nombre] = { telefono: a.telefono || '', email: a.email || '' };
    });
    res.json(contactos);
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
