const { supabase, ejecutar, obtenerTodo, responderError } = require('../config/supabase');

// Registra la inspección con sus normas y los correos generados, todo o nada
const crearPlanificacion = async (req, res) => {
  try {
    const { operador, fecha_inicio, correos } = req.body;
    if (!operador?.trim() || !fecha_inicio) {
      return res.status(400).json({ error: 'El operador y la fecha de inicio son requeridos' });
    }
    if (!Array.isArray(correos) || correos.length === 0) {
      return res.status(400).json({ error: 'Falta el correo de la planificación' });
    }

    const id = await ejecutar(supabase.rpc('registrar_planificacion', { p: req.body }));
    res.status(201).json({ mensaje: 'Planificación registrada exitosamente', id });
  } catch (error) {
    responderError(res, error);
  }
};

// Obtener eventos de inspecciones para el calendario
const obtenerEventosInspecciones = async (req, res) => {
  try {
    res.json(await obtenerTodo(() => supabase
      .from('v_inspecciones')
      .select('*')
      .order('fecha_inicio', { ascending: false })
      .order('id', { ascending: false })));
  } catch (error) {
    responderError(res, error);
  }
};

// Obtener inspecciones de un mes específico (para reporte)
const obtenerInspeccionesPorMes = async (req, res) => {
  try {
    const anio = Number(req.query.anio);
    const mes = Number(req.query.mes);
    if (!Number.isInteger(anio) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
      return res.status(400).json({ error: 'Año y mes requeridos' });
    }

    const primerDia = (a, m) => `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
    res.json(await obtenerTodo(() => supabase
      .from('v_inspecciones')
      .select('*')
      .gte('fecha_inicio', primerDia(anio, mes))
      .lt('fecha_inicio', mes === 12 ? primerDia(anio + 1, 1) : primerDia(anio, mes + 1))
      .order('fecha_inicio')
      .order('id')));
  } catch (error) {
    responderError(res, error);
  }
};

// Reprogramar una inspección. La fecha final la calcula la base con los días.
const reprogramarInspeccion = async (req, res) => {
  try {
    const { fecha_inicio, dias_inspeccion } = req.body;
    if (!fecha_inicio) {
      return res.status(400).json({ error: 'La fecha de inicio es requerida' });
    }

    const [evento] = await ejecutar(supabase.rpc('reprogramar_inspeccion', {
      p_id: req.params.id,
      p_fecha_inicio: fecha_inicio,
      p_dias: dias_inspeccion || null,
    }));

    if (!evento) return res.status(404).json({ error: 'Inspección no encontrada' });
    res.json({ mensaje: 'Inspección reprogramada exitosamente', evento });
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = { crearPlanificacion, obtenerEventosInspecciones, obtenerInspeccionesPorMes, reprogramarInspeccion };
