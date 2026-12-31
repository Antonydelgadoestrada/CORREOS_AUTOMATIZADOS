-- Esquema relacional del Sistema de Correos Automatizados (CAAE Perú)

-- ---------------------------------------------------------------- Catálogos

create table public.familias_norma (
  id smallint generated always as identity primary key,
  codigo text not null unique,
  nombre text not null,
  -- En el Word, las normas GLOBALG.A.P. no llevan número de visitas
  lleva_numero_visitas boolean not null default true
);

create table public.normas (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  familia_id smallint not null references public.familias_norma (id),
  orden integer not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create unique index normas_nombre_key on public.normas (lower(nombre));
create index normas_familia_id_idx on public.normas (familia_id);

create table public.alcances (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  creado_en timestamptz not null default now()
);
create unique index alcances_nombre_key on public.alcances (lower(nombre));

-- GRASP, FSMA, SPRING y Cadena de Custodia comparten los alcances de GLOBALG.A.P.,
-- así que solo GLOBALG.A.P. tiene filas aquí
create table public.norma_alcances (
  norma_id integer not null references public.normas (id) on delete cascade,
  alcance_id integer not null references public.alcances (id) on delete cascade,
  orden integer not null default 0,
  primary key (norma_id, alcance_id)
);
create index norma_alcances_alcance_id_idx on public.norma_alcances (alcance_id);

-- Lista "Alcance general" de la planificación; incluye combinaciones ya armadas
create table public.alcances_generales (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  orden integer not null default 0,
  activo boolean not null default true
);
create unique index alcances_generales_nombre_key on public.alcances_generales (lower(nombre));

create table public.tipos_visita (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  creado_en timestamptz not null default now()
);
create unique index tipos_visita_nombre_key on public.tipos_visita (lower(nombre));

create table public.familia_tipos_visita (
  familia_id smallint not null references public.familias_norma (id) on delete cascade,
  tipo_visita_id integer not null references public.tipos_visita (id) on delete cascade,
  orden integer not null default 0,
  primary key (familia_id, tipo_visita_id)
);
create index familia_tipos_visita_tipo_idx on public.familia_tipos_visita (tipo_visita_id);

create table public.modalidades (
  id smallint generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  orden integer not null default 0,
  activo boolean not null default true
);
create unique index modalidades_nombre_key on public.modalidades (lower(nombre));

create table public.auditores (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  telefono text,
  email text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create unique index auditores_nombre_key on public.auditores (lower(nombre));

create table public.plantillas (
  id smallint generated always as identity primary key,
  tipo text not null unique check (tipo in ('interna', 'externa', 'orden_trabajo')),
  nombre text not null,
  asunto text not null,
  creado_en timestamptz not null default now()
);

-- Una sola firma para toda la empresa
create table public.firma_empresa (
  id smallint primary key default 1 check (id = 1),
  nombre text,
  cargo text,
  contenido_html text,
  imagen_base64 text,
  nombre_imagen text,
  empresa_nombre text,
  telefono text,
  email text,
  web text,
  actualizado_en timestamptz not null default now()
);

-- -------------------------------------------------------------- Operaciones

create table public.operadores (
  id integer generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  numero_operador text check (numero_operador <> ''),
  creado_en timestamptz not null default now()
);
-- El número identifica al operador; sin número se distingue por el nombre
create unique index operadores_numero_key on public.operadores (numero_operador);
create unique index operadores_nombre_sin_numero_key
  on public.operadores (lower(nombre)) where numero_operador is null;

create table public.inspecciones (
  id bigint generated always as identity primary key,
  operador_id integer not null references public.operadores (id),
  auditor_id integer references public.auditores (id),
  modalidad_id smallint references public.modalidades (id),
  fecha_inicio date not null,
  dias_inspeccion integer not null default 1 check (dias_inspeccion between 1 and 365),
  -- El día de inicio cuenta: 3 días desde el 10 terminan el 12
  fecha_fin date not null generated always as (fecha_inicio + (dias_inspeccion - 1)) stored,
  estado text not null default 'programada' check (estado in ('programada', 'reprogramada')),
  cultivo_producto text,
  lugar text,
  persona_contacto text,
  analisis text,
  viaticos text,
  indicaciones text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index inspecciones_fecha_inicio_idx on public.inspecciones (fecha_inicio);
create index inspecciones_operador_id_idx on public.inspecciones (operador_id);
create index inspecciones_auditor_id_idx on public.inspecciones (auditor_id);
create index inspecciones_modalidad_id_idx on public.inspecciones (modalidad_id);

create table public.inspeccion_alcances (
  inspeccion_id bigint not null references public.inspecciones (id) on delete cascade,
  alcance_general_id integer not null references public.alcances_generales (id),
  orden integer not null default 0,
  primary key (inspeccion_id, alcance_general_id)
);
create index inspeccion_alcances_alcance_idx on public.inspeccion_alcances (alcance_general_id);

create table public.inspeccion_normas (
  id bigint generated always as identity primary key,
  inspeccion_id bigint not null references public.inspecciones (id) on delete cascade,
  norma_id integer not null references public.normas (id),
  orden integer not null default 0,
  unique (inspeccion_id, norma_id)
);
create index inspeccion_normas_norma_id_idx on public.inspeccion_normas (norma_id);

-- Cada norma lleva una o más líneas: alcance, tipo de visita, visitas y tipo adicional
create table public.inspeccion_norma_lineas (
  id bigint generated always as identity primary key,
  inspeccion_norma_id bigint not null references public.inspeccion_normas (id) on delete cascade,
  alcance_id integer references public.alcances (id),
  tipo_visita_id integer references public.tipos_visita (id),
  numero_visitas smallint check (numero_visitas between 1 and 10),
  tipo_visita_adicional_id integer references public.tipos_visita (id),
  orden integer not null default 0
);
create index inspeccion_norma_lineas_norma_idx on public.inspeccion_norma_lineas (inspeccion_norma_id);
create index inspeccion_norma_lineas_alcance_idx on public.inspeccion_norma_lineas (alcance_id);
create index inspeccion_norma_lineas_tipo_idx on public.inspeccion_norma_lineas (tipo_visita_id);
create index inspeccion_norma_lineas_adicional_idx on public.inspeccion_norma_lineas (tipo_visita_adicional_id);

-- Datos que solo lleva la Orden de Trabajo
create table public.formaciones (
  inspeccion_id bigint primary key references public.inspecciones (id) on delete cascade,
  tema text,
  fecha date,
  horario text,
  responsable text
);

create table public.reprogramaciones (
  id bigint generated always as identity primary key,
  inspeccion_id bigint not null references public.inspecciones (id) on delete cascade,
  fecha_inicio_anterior date not null,
  dias_anteriores integer not null,
  fecha_inicio_nueva date not null,
  dias_nuevos integer not null,
  creado_en timestamptz not null default now()
);
create index reprogramaciones_inspeccion_id_idx on public.reprogramaciones (inspeccion_id);

create table public.correos (
  id bigint generated always as identity primary key,
  inspeccion_id bigint references public.inspecciones (id) on delete set null,
  plantilla_id smallint references public.plantillas (id),
  productor text,
  destinatario text not null,
  asunto text not null,
  contenido text not null,
  contenido_html text,
  imagen_base64 text,
  modo_envio text not null default 'html' check (modo_envio in ('html', 'imagen')),
  fecha_envio timestamptz not null default now()
);
create index correos_inspeccion_id_idx on public.correos (inspeccion_id);
create index correos_plantilla_id_idx on public.correos (plantilla_id);
create index correos_fecha_envio_idx on public.correos (fecha_envio desc);

-- ----------------------------------------------------------------- Triggers

create function public.marcar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

create trigger auditores_actualizado before update on public.auditores
  for each row execute function public.marcar_actualizado();
create trigger firma_actualizada before update on public.firma_empresa
  for each row execute function public.marcar_actualizado();
create trigger inspecciones_actualizado before update on public.inspecciones
  for each row execute function public.marcar_actualizado();

-- ------------------------------------------------------------------- Vistas
-- Devuelven la misma forma que ya consume la aplicación.

create view public.v_opciones with (security_invoker = true) as
  select 'Norma base'::text as categoria, nombre as valor, orden, id from public.normas where activo
  union all
  select 'Alcance ' || n.nombre, a.nombre, na.orden, a.id
    from public.norma_alcances na
    join public.normas n on n.id = na.norma_id
    join public.alcances a on a.id = na.alcance_id
  union all
  select case f.codigo when 'organica' then 'Tipo de visita' else 'Tipo de visita ' || f.nombre end,
         t.nombre, ft.orden, t.id
    from public.familia_tipos_visita ft
    join public.familias_norma f on f.id = ft.familia_id
    join public.tipos_visita t on t.id = ft.tipo_visita_id
  union all
  select 'Alcance', nombre, orden, id from public.alcances_generales where activo
  union all
  select 'Modalidad', nombre, orden, id from public.modalidades where activo
  union all
  select 'Auditor', nombre, 0, id from public.auditores where activo;

create view public.v_inspecciones with (security_invoker = true) as
select
  i.id,
  'Auditoría - ' || o.nombre as titulo,
  o.nombre as operador,
  coalesce(o.numero_operador, '') as numero_operador,
  i.fecha_inicio,
  i.fecha_fin,
  i.dias_inspeccion,
  coalesce(a.nombre, '') as auditor,
  coalesce(nt.norma, '') as norma,
  coalesce(al.alcance, '') as alcance,
  coalesce(nt.tipo, '') as tipo,
  coalesce(m.nombre, '') as modalidad,
  coalesce(i.cultivo_producto, '') as cultivo_producto,
  coalesce(i.lugar, '') as lugar,
  coalesce(i.persona_contacto, '') as persona_contacto,
  i.estado,
  ''::text as descripcion,
  i.creado_en
from public.inspecciones i
join public.operadores o on o.id = i.operador_id
left join public.auditores a on a.id = i.auditor_id
left join public.modalidades m on m.id = i.modalidad_id
left join lateral (
  select string_agg(alc.nombre, ' + ' order by ia.orden) as alcance
  from public.inspeccion_alcances ia
  join public.alcances_generales alc on alc.id = ia.alcance_general_id
  where ia.inspeccion_id = i.id
) al on true
left join lateral (
  select
    -- "ORGANICO (848PT, NOP) + GLOBALG.A.P. + GRASP"
    concat_ws(' + ',
      'ORGANICO (' || string_agg(n.nombre, ', ' order by x.orden) filter (where f.codigo = 'organica') || ')',
      string_agg(n.nombre, ' + ' order by x.orden) filter (where f.codigo <> 'organica')
    ) as norma,
    string_agg(n.nombre || E':\n' || l.lineas, E'\n' order by x.orden) as tipo
  from public.inspeccion_normas x
  join public.normas n on n.id = x.norma_id
  join public.familias_norma f on f.id = n.familia_id
  left join lateral (
    select string_agg('• ' || t.texto, E'\n' order by t.orden) as lineas
    from (
      select li.orden, concat_ws(': ', lalc.nombre, nullif(concat_ws(' / ', tv.nombre,
        nullif(concat_ws(' ',
          case when li.numero_visitas = 1 then '1 visita' else li.numero_visitas || ' visitas' end,
          ta.nombre), '')), '')) as texto
      from public.inspeccion_norma_lineas li
      left join public.alcances lalc on lalc.id = li.alcance_id
      left join public.tipos_visita tv on tv.id = li.tipo_visita_id
      left join public.tipos_visita ta on ta.id = li.tipo_visita_adicional_id
      where li.inspeccion_norma_id = x.id
    ) t
    where t.texto <> ''
  ) l on true
  where x.inspeccion_id = i.id
) nt on true;

-- --------------------------------------------------------------- Funciones

create function public.agregar_opcion(p_categoria text, p_valor text) returns void
language plpgsql set search_path = '' as $$
declare
  v_valor text := btrim(p_valor);
  v_familia smallint;
  v_norma integer;
  v_id integer;
  v_filas integer;
begin
  if coalesce(v_valor, '') = '' then
    raise exception 'La opción no puede estar vacía' using errcode = '22023';
  end if;

  if p_categoria = 'Norma base' then
    -- Una norma nueva usa la lista general de tipos de visita
    insert into public.normas (nombre, familia_id, orden)
    values (v_valor, (select id from public.familias_norma where codigo = 'otras'),
            (select coalesce(max(orden), 0) + 1 from public.normas))
    on conflict (lower(nombre)) do update set activo = true where not public.normas.activo
    returning id into v_norma;
    if v_norma is null then
      raise exception 'La opción ya existe' using errcode = '23505';
    end if;
    -- Empieza con estos alcances, que luego se editan en Opciones
    insert into public.norma_alcances (norma_id, alcance_id, orden)
    select v_norma, a.id, x.orden
    from unnest(array['Agricultura', 'Grupo de Productores', 'Industrias', 'Insumos']) with ordinality x (nombre, orden)
    join public.alcances a on a.nombre = x.nombre
    where not exists (select 1 from public.norma_alcances na where na.norma_id = v_norma)
      and not exists (select 1 from public.normas n join public.familias_norma f on f.id = n.familia_id
                      where n.id = v_norma and f.codigo = 'globalgap');
    return;

  elsif p_categoria = 'Modalidad' then
    insert into public.modalidades (nombre, orden)
    values (v_valor, (select coalesce(max(orden), 0) + 1 from public.modalidades))
    on conflict (lower(nombre)) do update set activo = true where not public.modalidades.activo;

  elsif p_categoria = 'Auditor' then
    insert into public.auditores (nombre) values (v_valor)
    on conflict (lower(nombre)) do update set activo = true where not public.auditores.activo;

  elsif p_categoria = 'Alcance' then
    insert into public.alcances_generales (nombre, orden)
    values (v_valor, (select coalesce(max(orden), 0) + 1 from public.alcances_generales))
    on conflict (lower(nombre)) do update set activo = true where not public.alcances_generales.activo;

  elsif p_categoria like 'Alcance %' then
    select id into v_norma from public.normas where nombre = substr(p_categoria, 9);
    if v_norma is null then
      raise exception 'La categoría "%" no existe', p_categoria using errcode = '22023';
    end if;
    insert into public.alcances (nombre) values (v_valor) on conflict (lower(nombre)) do nothing;
    select id into v_id from public.alcances where lower(nombre) = lower(v_valor);
    insert into public.norma_alcances (norma_id, alcance_id, orden)
    values (v_norma, v_id,
            (select coalesce(max(orden), 0) + 1 from public.norma_alcances where norma_id = v_norma))
    on conflict do nothing;

  elsif p_categoria = 'Tipo de visita' or p_categoria like 'Tipo de visita %' then
    select id into v_familia from public.familias_norma
    where case codigo when 'organica' then 'Tipo de visita' else 'Tipo de visita ' || nombre end = p_categoria;
    if v_familia is null then
      raise exception 'La categoría "%" no existe', p_categoria using errcode = '22023';
    end if;
    insert into public.tipos_visita (nombre) values (v_valor) on conflict (lower(nombre)) do nothing;
    select id into v_id from public.tipos_visita where lower(nombre) = lower(v_valor);
    insert into public.familia_tipos_visita (familia_id, tipo_visita_id, orden)
    values (v_familia, v_id,
            (select coalesce(max(orden), 0) + 1 from public.familia_tipos_visita where familia_id = v_familia))
    on conflict do nothing;

  else
    raise exception 'La categoría "%" no existe', p_categoria using errcode = '22023';
  end if;

  get diagnostics v_filas = row_count;
  if v_filas = 0 then
    raise exception 'La opción ya existe' using errcode = '23505';
  end if;
end $$;

-- Quita la opción de los desplegables. Si ya se usó en una inspección, solo se
-- desactiva, para que el historial no pierda datos. Las normas siempre se
-- desactivan, porque sus alcances pueden estar compartidos con otras.
create function public.eliminar_opcion(p_categoria text, p_valor text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_categoria = 'Norma base' then
    update public.normas set activo = false where nombre = p_valor;
  elsif p_categoria = 'Modalidad' then
    update public.modalidades set activo = false where nombre = p_valor;
    delete from public.modalidades m where m.nombre = p_valor
      and not exists (select 1 from public.inspecciones i where i.modalidad_id = m.id);
  elsif p_categoria = 'Auditor' then
    update public.auditores set activo = false where nombre = p_valor;
    delete from public.auditores a where a.nombre = p_valor
      and not exists (select 1 from public.inspecciones i where i.auditor_id = a.id);
  elsif p_categoria = 'Alcance' then
    update public.alcances_generales set activo = false where nombre = p_valor;
    delete from public.alcances_generales a where a.nombre = p_valor
      and not exists (select 1 from public.inspeccion_alcances x where x.alcance_general_id = a.id);
  elsif p_categoria like 'Alcance %' then
    delete from public.norma_alcances na using public.normas n, public.alcances a
    where na.norma_id = n.id and na.alcance_id = a.id
      and n.nombre = substr(p_categoria, 9) and a.nombre = p_valor;
  elsif p_categoria = 'Tipo de visita' or p_categoria like 'Tipo de visita %' then
    delete from public.familia_tipos_visita ft using public.familias_norma f, public.tipos_visita t
    where ft.familia_id = f.id and ft.tipo_visita_id = t.id and t.nombre = p_valor
      and case f.codigo when 'organica' then 'Tipo de visita' else 'Tipo de visita ' || f.nombre end = p_categoria;
  end if;
end $$;

-- Guarda una planificación completa (operador, normas, líneas, alcances, formación
-- y correos) en una sola transacción: o se registra todo o no se registra nada.
create function public.registrar_planificacion(p jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  v_operador integer;
  v_inspeccion bigint;
  v_norma_id integer;
  v_inspeccion_norma bigint;
  v_numero text := nullif(btrim(p->>'numero_operador'), '');
  v_nombre text := btrim(p->>'operador');
  n jsonb; l jsonb; c jsonb; v_alcance text;
  i integer := 0; j integer;
  v_id integer; v_tipo integer; v_adicional integer;
begin
  if v_numero is not null then
    insert into public.operadores (nombre, numero_operador) values (v_nombre, v_numero)
    on conflict (numero_operador) do update set nombre = excluded.nombre
    returning id into v_operador;
  else
    insert into public.operadores (nombre) values (v_nombre)
    on conflict (lower(nombre)) where numero_operador is null do update set nombre = excluded.nombre
    returning id into v_operador;
  end if;

  insert into public.inspecciones (operador_id, auditor_id, modalidad_id, fecha_inicio, dias_inspeccion,
    cultivo_producto, lugar, persona_contacto, analisis, viaticos, indicaciones)
  values (
    v_operador,
    public.id_catalogo('auditores', p->>'auditor'),
    public.id_catalogo('modalidades', p->>'modalidad'),
    (p->>'fecha_inicio')::date,
    coalesce(nullif(p->>'dias_inspeccion', '')::integer, 1),
    nullif(p->>'cultivo_producto', ''), nullif(p->>'lugar', ''), nullif(p->>'persona_contacto', ''),
    nullif(p->>'analisis', ''), nullif(p->>'viaticos', ''), nullif(p->>'indicaciones', '')
  ) returning id into v_inspeccion;

  for v_alcance in select jsonb_array_elements_text(coalesce(p->'alcances', '[]')) loop
    i := i + 1;
    insert into public.inspeccion_alcances (inspeccion_id, alcance_general_id, orden)
    values (v_inspeccion, public.id_catalogo('alcances_generales', v_alcance), i) on conflict do nothing;
  end loop;

  i := 0;
  for n in select * from jsonb_array_elements(coalesce(p->'normas', '[]')) loop
    i := i + 1; j := 0;
    v_norma_id := public.id_catalogo('normas', n->>'norma');
    insert into public.inspeccion_normas (inspeccion_id, norma_id, orden)
    values (v_inspeccion, v_norma_id, i) returning id into v_inspeccion_norma;

    for l in select * from jsonb_array_elements(coalesce(n->'lineas', '[]')) loop
      v_id := public.id_catalogo('alcances', l->>'alcance');
      v_tipo := public.id_catalogo('tipos_visita', l->>'tipo');
      v_adicional := public.id_catalogo('tipos_visita', l->>'tipo_adicional');
      continue when coalesce(v_id, v_tipo, v_adicional) is null and coalesce(l->>'visitas', '') = '';
      j := j + 1;
      insert into public.inspeccion_norma_lineas
        (inspeccion_norma_id, alcance_id, tipo_visita_id, numero_visitas, tipo_visita_adicional_id, orden)
      -- La aplicación envía "2 visitas"
      values (v_inspeccion_norma, v_id, v_tipo, substring(l->>'visitas' from '\d+')::smallint, v_adicional, j);
    end loop;
  end loop;

  if coalesce(p->>'tema_formacion', '') || coalesce(p->>'fecha_formacion', '')
     || coalesce(p->>'horario_formacion', '') || coalesce(p->>'responsable_formacion', '') <> '' then
    insert into public.formaciones (inspeccion_id, tema, fecha, horario, responsable)
    values (v_inspeccion, nullif(p->>'tema_formacion', ''), nullif(p->>'fecha_formacion', '')::date,
            nullif(p->>'horario_formacion', ''), nullif(p->>'responsable_formacion', ''));
  end if;

  for c in select * from jsonb_array_elements(coalesce(p->'correos', '[]')) loop
    insert into public.correos (inspeccion_id, plantilla_id, productor, destinatario, asunto, contenido,
      contenido_html, imagen_base64, modo_envio)
    values (v_inspeccion, (select id from public.plantillas where tipo = c->>'tipo'), v_nombre,
      coalesce(nullif(c->>'destinatario', ''), 'Sin destinatario'), c->>'asunto', c->>'contenido',
      c->>'contenido_html', c->>'imagen_base64', coalesce(c->>'modo_envio', 'html'));
  end loop;

  return v_inspeccion;
end $$;

-- Busca un valor de catálogo por nombre. Vacío devuelve null; un nombre que no
-- existe es un error, para no guardar datos sueltos.
create function public.id_catalogo(p_tabla text, p_nombre text) returns integer
language plpgsql stable set search_path = '' as $$
declare v_id integer;
begin
  if coalesce(btrim(p_nombre), '') = '' then return null; end if;
  if p_tabla not in ('auditores', 'modalidades', 'alcances', 'alcances_generales', 'normas', 'tipos_visita') then
    raise exception 'Catálogo desconocido: %', p_tabla;
  end if;
  execute format('select id from public.%I where lower(nombre) = lower(btrim($1))', p_tabla)
    into v_id using p_nombre;
  if v_id is null then
    raise exception '"%" no existe en %', p_nombre, p_tabla using errcode = '23503';
  end if;
  return v_id;
end $$;

-- Cambia la fecha y deja constancia de la anterior
create function public.reprogramar_inspeccion(p_id bigint, p_fecha_inicio date, p_dias integer)
returns setof public.v_inspecciones
language plpgsql set search_path = '' as $$
declare v_antes public.inspecciones;
begin
  select * into v_antes from public.inspecciones where id = p_id for update;
  if not found then return; end if;

  update public.inspecciones
  set fecha_inicio = p_fecha_inicio, dias_inspeccion = coalesce(p_dias, dias_inspeccion), estado = 'reprogramada'
  where id = p_id;

  insert into public.reprogramaciones
    (inspeccion_id, fecha_inicio_anterior, dias_anteriores, fecha_inicio_nueva, dias_nuevos)
  values (p_id, v_antes.fecha_inicio, v_antes.dias_inspeccion, p_fecha_inicio,
          coalesce(p_dias, v_antes.dias_inspeccion));

  return query select * from public.v_inspecciones where id = p_id;
end $$;

-- --------------------------------------------------------------- Seguridad
-- Solo el backend (clave secreta, rol service_role) puede leer o escribir.
-- RLS sin políticas cierra el acceso con la clave pública.

alter table public.familias_norma enable row level security;
alter table public.normas enable row level security;
alter table public.alcances enable row level security;
alter table public.norma_alcances enable row level security;
alter table public.alcances_generales enable row level security;
alter table public.tipos_visita enable row level security;
alter table public.familia_tipos_visita enable row level security;
alter table public.modalidades enable row level security;
alter table public.auditores enable row level security;
alter table public.plantillas enable row level security;
alter table public.firma_empresa enable row level security;
alter table public.operadores enable row level security;
alter table public.inspecciones enable row level security;
alter table public.inspeccion_alcances enable row level security;
alter table public.inspeccion_normas enable row level security;
alter table public.inspeccion_norma_lineas enable row level security;
alter table public.formaciones enable row level security;
alter table public.reprogramaciones enable row level security;
alter table public.correos enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ------------------------------------------------------------ Datos fijos

insert into public.familias_norma (codigo, nombre, lleva_numero_visitas) values
  ('organica', 'ORGANICO', true),
  ('globalgap', 'GLOBALG.A.P.', false),
  ('otras', 'OTRAS', true);

insert into public.plantillas (tipo, nombre, asunto) values
  ('interna', 'Planificación Interna', 'Planificación Interna'),
  ('externa', 'Planificación Externa', 'Planificación Externa'),
  ('orden_trabajo', 'Orden de Trabajo', 'Orden de Trabajo');
