const db = require('../config/database');
const { ALCANCES_NORMA_NUEVA } = require('../config/opcionesPlantilla');
const { leerContactos, guardarContacto } = require('../config/contactosAuditores');

// Obtener todas las opciones
const obtenerOpciones = (req, res) => {
  try {
    const stmt = db.prepare(`
      SELECT categoria, valor FROM opciones
      ORDER BY categoria,
        -- Los desplegables por norma conservan el orden del Word
        CASE WHEN categoria = 'Norma base' OR categoria LIKE 'Alcance %' OR categoria LIKE 'Tipo de visita%'
          THEN id END,
        valor
    `);
    const rows = stmt.all();
    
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
const agregarOpcion = (req, res) => {
  try {
    const { categoria, opcion } = req.body;

    // Validar que categoria y opcion no estén vacíos
    if (!categoria || !categoria.trim()) {
      return res.status(400).json({ error: 'La categoría es requerida' });
    }

    if (!opcion || !opcion.trim()) {
      return res.status(400).json({ error: 'La opción no puede estar vacía' });
    }

    // Trimear valores
    const categoriaLimpia = categoria.trim();
    const opcionLimpia = opcion.trim();

    // Verificar si ya existe
    const existente = db.prepare(
      'SELECT * FROM opciones WHERE LOWER(categoria) = LOWER(?) AND LOWER(valor) = LOWER(?)'
    ).get(categoriaLimpia, opcionLimpia);

    if (existente) {
      return res.status(400).json({ error: 'La opción ya existe' });
    }

    // Insertar nueva opción
    const stmt = db.prepare(
      'INSERT INTO opciones (categoria, valor, creado_en) VALUES (?, ?, CURRENT_TIMESTAMP)'
    );
    db.transaction(() => {
      stmt.run(categoriaLimpia, opcionLimpia);

      // Una norma nueva empieza con sus alcances, que luego se editan en Opciones
      if (categoriaLimpia === 'Norma base') {
        const categoriaAlcance = `Alcance ${opcionLimpia}`;
        const tieneAlcances = db.prepare('SELECT 1 FROM opciones WHERE categoria = ?').get(categoriaAlcance);
        if (!tieneAlcances) {
          ALCANCES_NORMA_NUEVA.forEach((alcance) => stmt.run(categoriaAlcance, alcance));
        }
      }
    })();

    res.json({ success: true, message: `Opción "${opcionLimpia}" agregada a ${categoriaLimpia}` });
  } catch (error) {
    console.error('Error agregando opción:', error);
    res.status(500).json({ error: 'Error agregando opción' });
  }
};

// Eliminar opción
const eliminarOpcion = (req, res) => {
  try {
    const { categoria, opcion } = req.body;

    if (!categoria || !opcion) {
      return res.status(400).json({ error: 'Categoría y opción son requeridas' });
    }

    const stmt = db.prepare(
      'DELETE FROM opciones WHERE categoria = ? AND valor = ?'
    );
    stmt.run(categoria, opcion);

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
