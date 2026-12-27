-- Catálogos iniciales, tomados del Word "PLANTILLA PARA USAR ULTIMO".
-- Los auditores no van aquí porque son datos personales: se cargan con
-- backend/scripts/importarAuditores.js

insert into public.normas (nombre, familia_id, orden)
select x.nombre, f.id, x.orden
from unnest(array['848PT', 'NOP', 'RTPO', 'JAS', 'BIOSUISSE', 'LPO', 'GLOBALG.A.P.', 'GRASP', 'FSMA', 'SPRING', 'CADENA DE CUSTODIA (CoC)'])
  with ordinality x (nombre, orden)
join public.familias_norma f on f.codigo =
  case when x.nombre in ('GLOBALG.A.P.', 'GRASP', 'FSMA', 'SPRING', 'CADENA DE CUSTODIA (CoC)') then 'globalgap' else 'organica' end
order by x.orden;

insert into public.alcances_generales (nombre, orden)
select nombre, orden from unnest(array[
  'AGRICULTURA',
  'AGRICULTURA + INDUSTRIA',
  'CADENA DE CUSTODIA',
  'COMERCIALIZACION',
  'GLOBALG.A.P.Opc 1',
  'GLOBALG.A.P.Opc 1 multisitios',
  'GLOBALG.A.P.Opc 1 multisitios con SGC',
  'GLOBALG.A.P.Opc 2',
  'GRUPO DE PRODUCTORES',
  'GRUPO DE PRODUCTORES + COMERCIALIZACION',
  'GRUPO DE PRODUCTORES + INDUSTRIA',
  'INDUSTRIA',
  'INSUMOS',
  'PROCESAMIENTO',
  'PROCESSING',
  'PRODUCCION VEGETAL',
  'PRODUCCION VEGETAL + PROCESAMIENTO',
  'PRODUCCION VEGETAL GRUPO',
  'PRODUCCION VEGETAL GRUPO + PROCESAMIENTO',
  'REPACKER',
  'TRANSFORMACION'
]) with ordinality x (nombre, orden) order by orden;

insert into public.modalidades (nombre, orden)
select nombre, orden from unnest(array[
  'IN SITU',
  'TELEMATICO',
  'TELEMATICO + IN SITU'
]) with ordinality x (nombre, orden) order by orden;

create temporary table carga (clave text, valor text, orden integer) on commit drop;

insert into carga values
  ('848PT', 'Agricultura', 1),
  ('848PT', 'Grupo de Productores', 2),
  ('848PT', 'Industrias', 3),
  ('848PT', 'Insumos', 4),
  ('NOP', 'Agricultura', 1),
  ('NOP', 'Grupo de Productores', 2),
  ('NOP', 'Industrias', 3),
  ('NOP', 'Insumos', 4),
  ('RTPO', 'Agricultura', 1),
  ('RTPO', 'Grupo de Productores', 2),
  ('RTPO', 'Transformación', 3),
  ('RTPO', 'Comercialización', 4),
  ('RTPO', 'Insumos', 5),
  ('JAS', 'Agricultura', 1),
  ('JAS', 'Grupo de Productores', 2),
  ('JAS', 'Processing', 3),
  ('JAS', 'Repacker', 4),
  ('JAS', 'Insumos', 5),
  ('BIOSUISSE', 'Agricultura', 1),
  ('BIOSUISSE', 'Grupo de Productores', 2),
  ('BIOSUISSE', 'Industrias', 3),
  ('LPO', 'Producción Vegetal', 1),
  ('LPO', 'Producción Vegetal Grupo', 2),
  ('LPO', 'Procesamiento', 3),
  ('LPO', 'Insumos', 4),
  ('GLOBALG.A.P.', 'Opción 1', 1),
  ('GLOBALG.A.P.', 'Opción 1 + GRASP', 2),
  ('GLOBALG.A.P.', 'Opción 1 + FSMA', 3),
  ('GLOBALG.A.P.', 'Opción 1 + SPRING', 4),
  ('GLOBALG.A.P.', 'Opción 1 + GRASP + FSMA', 5),
  ('GLOBALG.A.P.', 'Opción 1 + GRASP + SPRING', 6),
  ('GLOBALG.A.P.', 'Opción 1 + FSMA + SPRING', 7),
  ('GLOBALG.A.P.', 'Opción 1 + GRASP + FSMA + SPRING', 8),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios', 9),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + GRASP', 10),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + FSMA', 11),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + SPRING', 12),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + GRASP + FSMA', 13),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + GRASP + SPRING', 14),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + FSMA + SPRING', 15),
  ('GLOBALG.A.P.', 'Opción 1 Multisitios + GRASP + FSMA + SPRING', 16),
  ('GLOBALG.A.P.', 'Opción 1 con SGC', 17),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + GRASP', 18),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + FSMA', 19),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + SPRING', 20),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + GRASP + FSMA', 21),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + GRASP + SPRING', 22),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + FSMA + SPRING', 23),
  ('GLOBALG.A.P.', 'Opción 1 con SGC + GRASP + FSMA + SPRING', 24),
  ('GLOBALG.A.P.', 'Opción 2', 25),
  ('GLOBALG.A.P.', 'Opción 2 + GRASP', 26),
  ('GLOBALG.A.P.', 'Opción 2 + FSMA', 27),
  ('GLOBALG.A.P.', 'Opción 2 + SPRING', 28),
  ('GLOBALG.A.P.', 'Opción 2 + GRASP + FSMA', 29),
  ('GLOBALG.A.P.', 'Opción 2 + GRASP + SPRING', 30),
  ('GLOBALG.A.P.', 'Opción 2 + FSMA + SPRING', 31),
  ('GLOBALG.A.P.', 'Opción 2 + GRASP + FSMA + SPRING', 32),
  ('GLOBALG.A.P.', 'Cadena de Custodia', 33);

insert into public.alcances (nombre)
select valor from carga group by valor order by min(orden), valor;

insert into public.norma_alcances (norma_id, alcance_id, orden)
select n.id, a.id, c.orden from carga c
join public.normas n on n.nombre = c.clave
join public.alcances a on a.nombre = c.valor;

truncate carga;
insert into carga values
  ('organica', 'Inicial', 1),
  ('organica', 'Seguimiento', 2),
  ('organica', 'Adicionales Planificadas No Anunciadas', 3),
  ('organica', 'Adicional No Planificada T1', 4),
  ('organica', 'Adicional No Planificada T2', 5),
  ('organica', 'Adicional No Planificada T3', 6),
  ('organica', 'Adicional No Planificada T4', 7),
  ('organica', 'Adicional No Planificada T4 No Anunciada', 8),
  ('organica', 'Adicional No Planificada T5', 9),
  ('organica', 'Adicional No Planificada T6', 10),
  ('organica', 'Adicional No Planificada T7', 11),
  ('organica', 'Adicional No Planificada T7 No Anunciada', 12),
  ('organica', 'Adicional Producto de Riesgo No Anunciada', 13),
  ('organica', 'Adicional Control Físico COI', 14),
  ('globalgap', 'Inicial', 1),
  ('globalgap', 'Seguimiento Anual', 2),
  ('globalgap', 'Adicional Obligatoria', 3),
  ('globalgap', 'Ampliación', 4),
  ('globalgap', 'Adicional No Planificada T1', 5),
  ('globalgap', 'Adicional No Planificada T3', 6),
  ('globalgap', 'Adicional No Planificada T4', 7),
  ('globalgap', 'Adicional No Planificada T5', 8);

insert into public.tipos_visita (nombre)
select valor from carga group by valor order by min(orden), valor;

insert into public.familia_tipos_visita (familia_id, tipo_visita_id, orden)
select f.id, t.id, c.orden from carga c
join public.familias_norma f on f.codigo = c.clave
join public.tipos_visita t on t.nombre = c.valor;
