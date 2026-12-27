const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error('❌ Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en backend/.env (usa backend/.env.example como guía)');
  process.exit(1);
}

// La clave secreta da acceso total a la base: solo se usa aquí, nunca en el frontend
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// supabase-js devuelve el error en lugar de lanzarlo
const ejecutar = async (consulta) => {
  const { data, error } = await consulta;
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data;
};

// Supabase entrega como máximo 1000 filas por consulta. "consultar" debe crear
// una consulta nueva, con un orden fijo, en cada llamada.
const TAMANO_PAGINA = 1000;
const obtenerTodo = async (consultar) => {
  const filas = [];
  for (;;) {
    const pagina = await ejecutar(consultar().range(filas.length, filas.length + TAMANO_PAGINA - 1));
    filas.push(...pagina);
    if (pagina.length < TAMANO_PAGINA) return filas;
  }
};

// Errores causados por los datos enviados, con un mensaje que el usuario puede corregir:
// dato inválido, catálogo inexistente, duplicado o regla de la tabla
const CODIGOS_DE_DATOS = ['22023', '22007', '22008', '22P02', '23502', '23503', '23505', '23514'];
const responderError = (res, error) => {
  console.error('Error:', error);
  res.status(CODIGOS_DE_DATOS.includes(error.code) ? 400 : 500).json({ error: error.message });
};

module.exports = { supabase, ejecutar, obtenerTodo, responderError };
