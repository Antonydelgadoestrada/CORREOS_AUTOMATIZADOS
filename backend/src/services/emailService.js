const supabase = require('../config/database');

// Obtener todos los correos
const obtenerCorreos = async () => {
  const { data, error } = await supabase
    .from('correos_enviados')
    .select('*')
    .order('fecha_envio', { ascending: false });
  if (error) throw error;
  return data;
};

// Obtener correos por productor
const obtenerCorreosPorProductor = async (productor) => {
  const { data, error } = await supabase
    .from('correos_enviados')
    .select('*')
    .eq('productor', productor)
    .order('fecha_envio', { ascending: false });
  if (error) throw error;
  return data;
};

// Guardar evento en calendario
const guardarEventoCalendario = async (productor, tipo_inspeccion, fecha_inicio, fecha_fin) => {
  const { data, error } = await supabase
    .from('eventos_inspecciones')
    .insert([{ titulo: productor, fecha_inicio, fecha_fin, descripcion: tipo_inspeccion }])
    .select('id')
    .single();
  if (error) throw error;
  return { id: data.id };
};

module.exports = {
  obtenerCorreos,
  obtenerCorreosPorProductor,
  guardarEventoCalendario,
};
