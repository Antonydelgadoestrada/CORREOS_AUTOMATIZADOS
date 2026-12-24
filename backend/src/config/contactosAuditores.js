// Teléfono y correo de cada auditor (salen en la planificación externa).
// Se guardan en un archivo local que NO se sube a git, porque son datos personales.
const fs = require('fs');
const path = require('path');

const archivo = process.env.CONTACTOS_PATH
  || path.join(__dirname, '../../data/contactos_auditores.json');

const leerContactos = () => {
  if (!fs.existsSync(archivo)) return {};
  return JSON.parse(fs.readFileSync(archivo, 'utf8'));
};

const guardarContacto = (nombre, { telefono, email }) => {
  const contactos = leerContactos();
  contactos[nombre] = { telefono: telefono || '', email: email || '' };
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  fs.writeFileSync(archivo, JSON.stringify(contactos, null, 2), 'utf8');
  return contactos;
};

module.exports = { leerContactos, guardarContacto };
