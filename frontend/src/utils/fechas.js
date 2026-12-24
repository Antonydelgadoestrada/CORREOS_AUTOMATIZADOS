// Fechas YYYY-MM-DD tratadas siempre como fecha local (evita desfases UTC-5 Lima)
const aTexto = (fecha) => {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// El día de inicio cuenta: 3 días desde el 10 terminan el 12
export const calcularFechaFin = (fechaInicio, dias) => {
  const numDias = parseInt(dias, 10);
  if (!fechaInicio || !numDias || numDias < 1) return '';
  const partes = String(fechaInicio).split('-').map(Number);
  if (partes.length !== 3) return '';
  return aTexto(new Date(partes[0], partes[1] - 1, partes[2] + numDias - 1));
};

// Cantidad de días entre dos fechas, contando ambas
export const contarDias = (fechaInicio, fechaFin) => {
  if (!fechaInicio || !fechaFin) return 1;
  const [y1, m1, d1] = fechaInicio.split('-').map(Number);
  const [y2, m2, d2] = fechaFin.split('-').map(Number);
  const dias = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000) + 1;
  return Math.max(1, dias);
};
