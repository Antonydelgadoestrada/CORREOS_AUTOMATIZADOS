const Database = require('better-sqlite3');
const path = require('path');
require('dotenv').config();

// Usar BD local portátil en la carpeta del proyecto
const dbPath = process.env.DB_PATH || path.join(__dirname, '../../data/correos.db');

// Crear directorio data si no existe
const fs = require('fs');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Conectar a SQLite
const db = new Database(dbPath);

// Habilitar foreign keys
db.pragma('foreign_keys = ON');

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS plantillas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    asunto TEXT NOT NULL,
    contenido_html TEXT,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS opciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria TEXT NOT NULL,
    valor TEXT NOT NULL,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS correos_enviados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plantilla_id INTEGER,
    productor TEXT,
    destinatario TEXT,
    asunto TEXT,
    contenido TEXT,
    contenido_html TEXT,
    fecha_envio DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plantilla_id) REFERENCES plantillas(id)
  );

  CREATE TABLE IF NOT EXISTS eventos_inspecciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT,
    operador TEXT,
    numero_operador TEXT,
    fecha_inicio DATETIME NOT NULL,
    fecha_fin DATETIME NOT NULL,
    dias_inspeccion INTEGER,
    auditor TEXT,
    norma TEXT,
    alcance TEXT,
    tipo TEXT,
    modalidad TEXT,
    cultivo_producto TEXT,
    lugar TEXT,
    persona_contacto TEXT,
    estado TEXT DEFAULT 'Programada',
    descripcion TEXT,
    creado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS firma_empresa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT,
    cargo TEXT,
    contenido_html TEXT,
    imagen_base64 TEXT,
    nombre_imagen TEXT,
    empresa_nombre TEXT,
    telefono TEXT,
    email TEXT,
    web TEXT,
    actualizado_en DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migrar columnas nuevas en tablas existentes (safe: ignora si ya existen)
const migrarColumnas = [
  "ALTER TABLE correos_enviados ADD COLUMN imagen_base64 TEXT",
  "ALTER TABLE correos_enviados ADD COLUMN modo_envio TEXT DEFAULT 'html'",
];
for (const sql of migrarColumnas) {
  try { db.prepare(sql).run(); } catch (_) { /* columna ya existe */ }
}

// Cargar una sola vez los desplegables por norma. user_version evita que vuelvan
// a aparecer las opciones que el usuario elimine después.
if (db.pragma('user_version', { simple: true }) < 1) {
  const { OPCIONES_PLANTILLA } = require('./opcionesPlantilla');
  const { leerContactos } = require('./contactosAuditores');
  const normalizar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

  db.transaction(() => {
    const insertar = db.prepare('INSERT INTO opciones (categoria, valor) VALUES (?, ?)');
    const existentes = db.prepare('SELECT categoria, valor FROM opciones').all();
    const yaExiste = new Set(existentes.map((o) => `${o.categoria}|${normalizar(o.valor)}`));
    const agregar = (categoria, valor) => {
      const clave = `${categoria}|${normalizar(valor)}`;
      if (yaExiste.has(clave)) return;
      insertar.run(categoria, valor);
      yaExiste.add(clave);
    };

    Object.entries(OPCIONES_PLANTILLA).forEach(([categoria, valores]) => {
      valores.forEach((valor) => agregar(categoria, valor));
    });
    Object.keys(leerContactos()).forEach((nombre) => agregar('Auditor', nombre));
    db.pragma('user_version = 1');
  })();
}

console.log(`✅ Base de datos SQLite portátil: ${dbPath}`);

module.exports = db;
