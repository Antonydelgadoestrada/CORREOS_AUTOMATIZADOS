// Copia a Supabase los auditores de esta computadora: los nombres de la base SQLite
// anterior y los teléfonos y correos de data/contactos_auditores.json.
// Se puede ejecutar más de una vez. Uso, desde la carpeta backend:
//   node scripts/importarAuditores.js
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { supabase, ejecutar } = require('../src/config/supabase');

const rutaBase = path.join(__dirname, '../data/correos.db');
const rutaContactos = path.join(__dirname, '../data/contactos_auditores.json');

const importar = async () => {
  const contactos = fs.existsSync(rutaContactos) ? JSON.parse(fs.readFileSync(rutaContactos, 'utf8')) : {};
  const nombres = fs.existsSync(rutaBase)
    ? new Database(rutaBase, { readonly: true })
      .prepare("SELECT valor FROM opciones WHERE categoria = 'Auditor'").all().map((o) => o.valor)
    : [];

  const existentes = await ejecutar(supabase.from('auditores').select('nombre'));
  const clave = (nombre) => nombre.trim().toLowerCase();
  const registrados = new Map(existentes.map(({ nombre }) => [clave(nombre), nombre]));

  for (const nombre of [...nombres, ...Object.keys(contactos)]) {
    if (!registrados.has(clave(nombre))) {
      await ejecutar(supabase.from('auditores').insert({ nombre: nombre.trim() }));
      registrados.set(clave(nombre), nombre.trim());
    }
  }

  for (const [nombre, { telefono, email }] of Object.entries(contactos)) {
    await ejecutar(supabase
      .from('auditores')
      .update({ telefono: telefono || null, email: email || null })
      .eq('nombre', registrados.get(clave(nombre))));
  }

  console.log(`✅ ${registrados.size} auditores en Supabase, ${Object.keys(contactos).length} con contacto actualizado`);
};

importar().catch((error) => {
  console.error('❌ No se pudieron importar los auditores:', error.message);
  process.exit(1);
});
