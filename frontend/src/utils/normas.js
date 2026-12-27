// Una planificación puede llevar varias normas. Cada norma tiene una o más líneas
// con su alcance, tipo de visita, número de visitas y tipo de visita adicional.
const NORMAS_ORGANICAS = ['848PT', 'NOP', 'RTPO', 'JAS', 'BIOSUISSE', 'LPO'];
const FAMILIA_GLOBALGAP = ['GLOBALG.A.P.', 'GRASP', 'FSMA', 'SPRING', 'CADENA DE CUSTODIA (CoC)'];

export const VISITAS = Array.from({ length: 10 }, (_, i) => (i === 0 ? '1 visita' : `${i + 1} visitas`));

export const crearLinea = () => ({ alcance: '', tipo: '', visitas: '', tipo_adicional: '' });

export const esGlobalGap = (norma) => FAMILIA_GLOBALGAP.includes(norma);

// Categoría de Opciones que alimenta cada desplegable. El formulario y la pestaña
// Opciones usan estas mismas funciones, así que siempre muestran lo mismo.
// GRASP, FSMA, SPRING y Cadena de Custodia comparten las listas de GLOBALG.A.P.
export const categoriaAlcance = (norma) => `Alcance ${esGlobalGap(norma) ? 'GLOBALG.A.P.' : norma}`;
export const categoriaTipo = (norma) => (esGlobalGap(norma) ? 'Tipo de visita GLOBALG.A.P.' : 'Tipo de visita');

export const opcionesDeNorma = (opciones, norma) => ({
  alcances: opciones[categoriaAlcance(norma)] || [],
  tipos: opciones[categoriaTipo(norma)] || [],
});

// Categorías editables en Opciones, con el texto que ve el usuario
export const categoriasEditables = (opciones) => {
  const normas = opciones['Norma base'] || [];
  const agrupar = (categoriaDe) => {
    const grupos = new Map();
    normas.forEach((norma) => {
      const categoria = categoriaDe(norma);
      grupos.set(categoria, [...(grupos.get(categoria) || []), norma]);
    });
    return [...grupos];
  };
  return [
    { id: 'Norma base', nombre: 'Normas' },
    ...agrupar(categoriaAlcance).map(([id, usan]) => ({ id, nombre: `Alcance de ${usan.join(', ')}` })),
    ...agrupar(categoriaTipo).map(([id, usan]) => ({ id, nombre: `Tipo de visita de ${usan.join(', ')}` })),
    { id: 'Alcance', nombre: 'Alcance general' },
    { id: 'Modalidad', nombre: 'Modalidad' },
    { id: 'Auditor', nombre: 'Auditor' },
  ];
};

// Conserva lo ya llenado en las normas que siguen elegidas y respeta el orden de la lista
export const actualizarNormas = (actuales, elegidas, orden = []) => {
  const posicion = (n) => (orden.includes(n) ? orden.indexOf(n) : orden.length);
  return [...elegidas]
    .sort((a, b) => posicion(a) - posicion(b))
    .map((norma) => actuales.find((n) => n.norma === norma) || { norma, lineas: [crearLinea()] });
};

// "ORGANICO (848PT, NOP, RTPO) + GLOBALG.A.P. + GRASP"
export const textoNorma = (normas) => {
  const nombres = normas.map((n) => n.norma);
  const organicas = nombres.filter((n) => NORMAS_ORGANICAS.includes(n));
  const otras = nombres.filter((n) => !NORMAS_ORGANICAS.includes(n));
  return [...(organicas.length ? [`ORGANICO (${organicas.join(', ')})`] : []), ...otras].join(' + ');
};

// "Grupo de Productores: Seguimiento / 2 visitas Adicional No Planificada T6"
export const textoLinea = ({ alcance, tipo, visitas, tipo_adicional }) => {
  const visita = [tipo, [visitas, tipo_adicional].filter(Boolean).join(' ')].filter(Boolean).join(' / ');
  return [alcance, visita].filter(Boolean).join(': ');
};

// Texto del campo TIPO: el nombre de cada norma y debajo sus líneas
export const textoTipo = (normas) => normas
  .map(({ norma, lineas }) => ({ norma, textos: lineas.map(textoLinea).filter(Boolean) }))
  .filter(({ textos }) => textos.length > 0)
  .map(({ norma, textos }) => [`${norma}:`, ...textos.map((t) => `• ${t}`)].join('\n'))
  .join('\n');
