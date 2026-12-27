// Desplegables por norma, tomados del Word "PLANTILLA PARA USAR ULTIMO".
// Solo se usan para cargar la base de datos la primera vez; después se editan
// desde la pestaña Opciones.
const TIPOS_VISITA = [
  'Inicial',
  'Seguimiento',
  'Adicionales Planificadas No Anunciadas',
  'Adicional No Planificada T1',
  'Adicional No Planificada T2',
  'Adicional No Planificada T3',
  'Adicional No Planificada T4',
  'Adicional No Planificada T4 No Anunciada',
  'Adicional No Planificada T5',
  'Adicional No Planificada T6',
  'Adicional No Planificada T7',
  'Adicional No Planificada T7 No Anunciada',
  'Adicional Producto de Riesgo No Anunciada',
  'Adicional Control Físico COI',
];

const COMPLEMENTOS_GLOBALGAP = [
  '', ' + GRASP', ' + FSMA', ' + SPRING', ' + GRASP + FSMA',
  ' + GRASP + SPRING', ' + FSMA + SPRING', ' + GRASP + FSMA + SPRING',
];
const OPCIONES_GLOBALGAP = ['Opción 1', 'Opción 1 Multisitios', 'Opción 1 con SGC', 'Opción 2']
  .flatMap((opcion) => COMPLEMENTOS_GLOBALGAP.map((c) => opcion + c));

module.exports = {
  'Norma base': [
    '848PT', 'NOP', 'RTPO', 'JAS', 'BIOSUISSE', 'LPO',
    'GLOBALG.A.P.', 'GRASP', 'FSMA', 'SPRING', 'CADENA DE CUSTODIA (CoC)',
  ],
  'Alcance 848PT': ['Agricultura', 'Grupo de Productores', 'Industrias', 'Insumos'],
  'Alcance NOP': ['Agricultura', 'Grupo de Productores', 'Industrias', 'Insumos'],
  'Alcance RTPO': ['Agricultura', 'Grupo de Productores', 'Transformación', 'Comercialización', 'Insumos'],
  'Alcance JAS': ['Agricultura', 'Grupo de Productores', 'Processing', 'Repacker', 'Insumos'],
  'Alcance BIOSUISSE': ['Agricultura', 'Grupo de Productores', 'Industrias'],
  'Alcance LPO': ['Producción Vegetal', 'Producción Vegetal Grupo', 'Procesamiento', 'Insumos'],
  'Alcance GLOBALG.A.P.': [...OPCIONES_GLOBALGAP, 'Cadena de Custodia'],
  'Tipo de visita': TIPOS_VISITA,
  'Tipo de visita GLOBALG.A.P.': [
    'Inicial', 'Seguimiento Anual', 'Adicional Obligatoria', 'Ampliación',
    'Adicional No Planificada T1', 'Adicional No Planificada T3',
    'Adicional No Planificada T4', 'Adicional No Planificada T5',
  ],
};
