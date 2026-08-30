-- ═══════════════════════════════════════════════════════════════════
-- supabase_estatisticas.sql — FASE 1
--
-- Observación estatística de improvisación. Modelo XENÉRICO: dentro de
-- seis meses ten que poder inventarse unha métrica nova sen tocar unha
-- soa columna.
--
-- ── AS TRES DECISIÓNS QUE SOSTEÑEN O RESTO ─────────────────────────
--
-- 1. ⚠️ `obs_eventos` É A ÚNICA TÁBOA DE FEITOS. Todo o demais
--    derívase dela ao consultar: «propostas por impro» non se garda,
--    calcúlase. Gardar os totais faría que corrixir un evento vello
--    deixase as estatísticas mentindo ata que alguén recalculase.
--
-- 2. ⚠️ `valor` VAI EN JSONB. Un contador, un si/non, unha categoría,
--    unha escala e unha duración caben todos aí. É o que permite
--    engadir un tipo de métrica novo sen migración. Unha columna por
--    tipo obrigaría a modificar a táboa cada vez.
--
-- 3. ⚠️ `obs_impro_persoas` NON É ADMINISTRATIVA. É o DENOMINADOR.
--    Sen ela «23 propostas» non se pode comparar con «17 propostas»,
--    porque non se sabe quen xogou cantas impros. E non se pode
--    reconstruír despois: unha sesión rexistrada sen anotar quen
--    xogaba cada impro queda inservible para calquera media, para
--    sempre. É a primeira táboa que hai que encher, non a última.
--
-- Executar no SQL Editor. Idempotente.
-- ═══════════════════════════════════════════════════════════════════


-- ═══ 1. COMPETICIÓNS ═══════════════════════════════════════════════
create table if not exists public.obs_competicions (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  descricion  text default '',
  data_inicio date,
  data_fin    date,
  -- Preferencias da competición que non merecen columna: se rexistra
  -- por xogador ou por acción, orde das métricas na botonera…
  config      jsonb not null default '{}'::jsonb,
  arquivada   boolean not null default false,
  dono        uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz default now()
);

-- ═══ 2. QUEN PODE QUE ═══════════════════════════════════════════════
-- ⚠️ Non se crea un sistema de permisos paralelo: isto é unha táboa de
-- pertenza contra `auth.users`, e a identidade segue vindo de `perfis`
-- e de `is_admin()`, coma no resto da app.
--
-- ⚠️ E SOBRE COMPARTIR CUN GRUPO: hoxe NON se pode, e non é un
-- descoido. `grupos` é unha etiqueta persoal —cada quen ten os seus, sen
-- pertenza real—, así que «o grupo» non identifica a ningún usuario
-- contra o que comprobar nada. Iso é S08, que segue sen decidir. Cando
-- se faga, engádese aquí unha fila con `grupo_id` en vez de `user_id` e
-- xa está: por iso a táboa se chama «acceso» e non «convidados».
create table if not exists public.obs_acceso (
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  rol            text not null default 'lector',
  created_at     timestamptz default now(),
  primary key (competicion_id, user_id),
  constraint obs_acceso_rol_ok check (rol in ('observador','lector'))
);
-- «creador» non é un rol desta táboa: é `obs_competicions.dono`. Un rol
-- que se pode borrar da táboa de pertenza deixaría competicións orfas.

create index if not exists obs_acceso_user_idx on public.obs_acceso(user_id);

-- ═══ 3. PARTICIPANTES ══════════════════════════════════════════════
-- Texto libre. `universo_id` queda aí sen usar na fase 1: cando se
-- queira ligar unha persoa á súa ficha do directorio, é unha columna
-- que xa existe e ningunha fila hai que tocar.
create table if not exists public.obs_persoas (
  id             uuid primary key default gen_random_uuid(),
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  nome           text not null,
  equipo         text default '',
  emoji          text default '',
  universo_id    uuid references public.universo(id) on delete set null,
  activa         boolean not null default true,
  orde           integer not null default 100,
  created_at     timestamptz default now()
);
create index if not exists obs_persoas_comp_idx on public.obs_persoas(competicion_id);

-- ═══ 4. SESIÓNS E IMPROS ═══════════════════════════════════════════
create table if not exists public.obs_sesions (
  id             uuid primary key default gen_random_uuid(),
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  nome           text not null,
  data           date,
  orde           integer not null default 100,
  created_at     timestamptz default now()
);
create index if not exists obs_sesions_comp_idx on public.obs_sesions(competicion_id);

-- ⚠️ `partido_id` créase xa, e queda BALEIRO na fase 1. Non hai
-- interface para matchs porque uns adestramentos non os precisan, pero
-- unha columna nula non custa nada e evita unha migración o día que un
-- torneo si os precise.
create table if not exists public.obs_partidos (
  id         uuid primary key default gen_random_uuid(),
  sesion_id  uuid not null references public.obs_sesions(id) on delete cascade,
  nome       text not null,
  marcador   jsonb not null default '{}'::jsonb,
  orde       integer not null default 100
);

create table if not exists public.obs_impros (
  id         uuid primary key default gen_random_uuid(),
  sesion_id  uuid not null references public.obs_sesions(id) on delete cascade,
  partido_id uuid references public.obs_partidos(id) on delete set null,
  nome       text default '',
  orde       integer not null default 100,
  comezo     timestamptz,
  fin        timestamptz,
  created_at timestamptz default now()
);
create index if not exists obs_impros_sesion_idx on public.obs_impros(sesion_id);

-- ⚠️ O DENOMINADOR. Ver a nota 3 da cabeceira.
create table if not exists public.obs_impro_persoas (
  impro_id  uuid not null references public.obs_impros(id) on delete cascade,
  persoa_id uuid not null references public.obs_persoas(id) on delete cascade,
  primary key (impro_id, persoa_id)
);
create index if not exists obs_impro_persoas_persoa_idx on public.obs_impro_persoas(persoa_id);

-- ═══ 5. MÉTRICAS ═══════════════════════════════════════════════════
-- ⚠️ `id` é estable e NON se reutiliza. Renomear «Propón» a «Ofrece»
-- non toca ningún evento: os eventos apuntan ao id. É o que pide o §21.
--
-- ⚠️ E non se borran: `arquivada`. Borrar unha métrica con eventos
-- levaría por diante datos que xa non se poden volver observar —a impro
-- rematou hai un mes—. Desactivada desaparece da botonera e segue
-- contando no histórico.
create table if not exists public.obs_metricas (
  id             uuid primary key default gen_random_uuid(),
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  nome           text not null,
  descricion     text default '',
  emoji          text default '',
  categoria      text default '',
  tipo           text not null default 'contador',
  ambito         text not null default 'persoa',
  -- Opcións do tipo: categorías dunha lista, mínimo e máximo dunha
  -- escala… Vai en jsonb polo mesmo motivo que `valor`.
  opcions        jsonb not null default '{}'::jsonb,
  rapida         boolean not null default true,   -- sae na botonera de rexistro
  orde           integer not null default 100,
  activa         boolean not null default true,
  arquivada      boolean not null default false,
  created_at     timestamptz default now(),
  constraint obs_metricas_tipo_ok
    check (tipo in ('contador','sinon','categoria','escala','numero','duracion','texto')),
  constraint obs_metricas_ambito_ok
    check (ambito in ('persoa','equipo','parella','impro','sesion','competicion'))
);
create index if not exists obs_metricas_comp_idx on public.obs_metricas(competicion_id);

-- ═══ 6. OS EVENTOS ═════════════════════════════════════════════════
-- ⚠️ Aquí NON se usa o patrón de `escaletas` e `planos` —o documento
-- enteiro nun jsonb—. Aqueles léense enteiros e edítanse enteiros;
-- estes cóntanse, agrúpanse e fíltranse. Nun blob non se poden indexar.
create table if not exists public.obs_eventos (
  id             uuid primary key default gen_random_uuid(),
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  sesion_id      uuid references public.obs_sesions(id) on delete cascade,
  impro_id       uuid references public.obs_impros(id) on delete cascade,
  metrica_id     uuid not null references public.obs_metricas(id) on delete cascade,
  persoa_id      uuid references public.obs_persoas(id) on delete cascade,
  -- Para métricas de ámbito «parella». Nula no resto. É o §14 sen
  -- construír nada: unha columna nula non estorba e sen ela habería que
  -- migrar a táboa de eventos, que é a que máis filas terá.
  persoa_id_b    uuid references public.obs_persoas(id) on delete cascade,
  equipo         text,
  valor          jsonb not null default '1'::jsonb,
  ts             timestamptz not null default now(),
  observador_id  uuid references auth.users(id) on delete set null,
  created_at     timestamptz default now()
);
-- Os índices son os das tres preguntas que se van facer sempre: «que
-- pasou nesta impro», «que fixo esta persoa» e «canto hai desta métrica».
create index if not exists obs_eventos_impro_idx   on public.obs_eventos(impro_id);
create index if not exists obs_eventos_persoa_idx  on public.obs_eventos(persoa_id);
create index if not exists obs_eventos_comp_ts_idx on public.obs_eventos(competicion_id, ts desc);

-- ═══ 7. NOTAS ══════════════════════════════════════════════════════
-- ⚠️ Táboa aparte a propósito: as notas non poden contaminar ningún
-- cálculo (§18). Se fosen unha métrica de tipo texto acabarían dentro
-- dalgunha media por descoido.
create table if not exists public.obs_notas (
  id             uuid primary key default gen_random_uuid(),
  competicion_id uuid not null references public.obs_competicions(id) on delete cascade,
  sesion_id      uuid references public.obs_sesions(id) on delete cascade,
  impro_id       uuid references public.obs_impros(id) on delete cascade,
  persoa_id      uuid references public.obs_persoas(id) on delete cascade,
  texto          text not null,
  autor_id       uuid references auth.users(id) on delete set null,
  created_at     timestamptz default now()
);
create index if not exists obs_notas_comp_idx on public.obs_notas(competicion_id);


-- ═══ 8. RLS ════════════════════════════════════════════════════════
-- ⚠️ Unha función e non a condición repetida en trinta políticas: se
-- se copia a man, o día que cambie o criterio quedan sete políticas ao
-- día e unha non. Fixádelle o `search_path`, que é `security definer`.
create or replace function public.obs_pode_ver(comp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.obs_competicions c
                  where c.id = comp and c.dono = auth.uid())
      or exists (select 1 from public.obs_acceso a
                  where a.competicion_id = comp and a.user_id = auth.uid())
      or public.is_admin();
$$;

create or replace function public.obs_pode_rexistrar(comp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.obs_competicions c
                  where c.id = comp and c.dono = auth.uid())
      or exists (select 1 from public.obs_acceso a
                  where a.competicion_id = comp and a.user_id = auth.uid()
                    and a.rol = 'observador')
      or public.is_admin();
$$;

create or replace function public.obs_e_dono(comp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.obs_competicions c
                  where c.id = comp and c.dono = auth.uid())
      or public.is_admin();
$$;

alter table public.obs_competicions    enable row level security;
alter table public.obs_acceso          enable row level security;
alter table public.obs_persoas         enable row level security;
alter table public.obs_sesions         enable row level security;
alter table public.obs_partidos        enable row level security;
alter table public.obs_impros          enable row level security;
alter table public.obs_impro_persoas   enable row level security;
alter table public.obs_metricas        enable row level security;
alter table public.obs_eventos         enable row level security;
alter table public.obs_notas           enable row level security;

drop policy if exists obs_comp_select on public.obs_competicions;
create policy obs_comp_select on public.obs_competicions for select
  using (public.obs_pode_ver(id));
drop policy if exists obs_comp_insert on public.obs_competicions;
create policy obs_comp_insert on public.obs_competicions for insert
  with check (dono = auth.uid());
drop policy if exists obs_comp_update on public.obs_competicions;
create policy obs_comp_update on public.obs_competicions for update
  using (public.obs_e_dono(id)) with check (public.obs_e_dono(id));
drop policy if exists obs_comp_delete on public.obs_competicions;
create policy obs_comp_delete on public.obs_competicions for delete
  using (public.obs_e_dono(id));

drop policy if exists obs_acceso_select on public.obs_acceso;
create policy obs_acceso_select on public.obs_acceso for select
  using (user_id = auth.uid() or public.obs_e_dono(competicion_id));
drop policy if exists obs_acceso_write on public.obs_acceso;
create policy obs_acceso_write on public.obs_acceso for all
  using (public.obs_e_dono(competicion_id)) with check (public.obs_e_dono(competicion_id));

-- Configuración: ver quen poida ver, escribir só quen sexa dono.
do $$
declare t text;
begin
  foreach t in array array['obs_persoas','obs_sesions','obs_metricas'] loop
    execute format('drop policy if exists %I on public.%I', t||'_select', t);
    execute format('create policy %I on public.%I for select using (public.obs_pode_ver(competicion_id))', t||'_select', t);
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('create policy %I on public.%I for all using (public.obs_e_dono(competicion_id)) with check (public.obs_e_dono(competicion_id))', t||'_write', t);
  end loop;
end $$;

-- Impros e partidos non levan `competicion_id`: chégase pola sesión.
drop policy if exists obs_partidos_select on public.obs_partidos;
create policy obs_partidos_select on public.obs_partidos for select
  using (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_pode_ver(s.competicion_id)));
drop policy if exists obs_partidos_write on public.obs_partidos;
create policy obs_partidos_write on public.obs_partidos for all
  using (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_e_dono(s.competicion_id)))
  with check (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_e_dono(s.competicion_id)));

drop policy if exists obs_impros_select on public.obs_impros;
create policy obs_impros_select on public.obs_impros for select
  using (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_pode_ver(s.competicion_id)));
-- ⚠️ As impros SI as pode crear quen observa, non só quen é dono: en
-- directo aparecen impros que non estaban na escaleta, e ter que
-- pedirlle permiso a alguén no medio dun show non é unha opción.
drop policy if exists obs_impros_write on public.obs_impros;
create policy obs_impros_write on public.obs_impros for all
  using (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_pode_rexistrar(s.competicion_id)))
  with check (exists (select 1 from public.obs_sesions s
                  where s.id = sesion_id and public.obs_pode_rexistrar(s.competicion_id)));

drop policy if exists obs_ip_select on public.obs_impro_persoas;
create policy obs_ip_select on public.obs_impro_persoas for select
  using (exists (select 1 from public.obs_impros i join public.obs_sesions s on s.id = i.sesion_id
                  where i.id = impro_id and public.obs_pode_ver(s.competicion_id)));
drop policy if exists obs_ip_write on public.obs_impro_persoas;
create policy obs_ip_write on public.obs_impro_persoas for all
  using (exists (select 1 from public.obs_impros i join public.obs_sesions s on s.id = i.sesion_id
                  where i.id = impro_id and public.obs_pode_rexistrar(s.competicion_id)))
  with check (exists (select 1 from public.obs_impros i join public.obs_sesions s on s.id = i.sesion_id
                  where i.id = impro_id and public.obs_pode_rexistrar(s.competicion_id)));

drop policy if exists obs_eventos_select on public.obs_eventos;
create policy obs_eventos_select on public.obs_eventos for select
  using (public.obs_pode_ver(competicion_id));
drop policy if exists obs_eventos_insert on public.obs_eventos;
create policy obs_eventos_insert on public.obs_eventos for insert
  with check (public.obs_pode_rexistrar(competicion_id) and observador_id = auth.uid());
-- ⚠️ Cada quen corrixe o SEU. Un observador borrando os eventos doutro
-- é imposible de detectar despois: non queda rastro de que existiron.
-- Quen é dono si pode, porque é quen responde da competición.
drop policy if exists obs_eventos_update on public.obs_eventos;
create policy obs_eventos_update on public.obs_eventos for update
  using (observador_id = auth.uid() or public.obs_e_dono(competicion_id));
drop policy if exists obs_eventos_delete on public.obs_eventos;
create policy obs_eventos_delete on public.obs_eventos for delete
  using (observador_id = auth.uid() or public.obs_e_dono(competicion_id));

drop policy if exists obs_notas_select on public.obs_notas;
create policy obs_notas_select on public.obs_notas for select
  using (public.obs_pode_ver(competicion_id));
drop policy if exists obs_notas_write on public.obs_notas;
create policy obs_notas_write on public.obs_notas for all
  using (public.obs_pode_rexistrar(competicion_id)) with check (public.obs_pode_rexistrar(competicion_id));


-- ═══ 9. GRANTS ═════════════════════════════════════════════════════
-- ⚠️ RLS ≠ GRANT: o permiso compróbase ANTES da política. Sen isto,
-- Postgres responde «permission denied» sen chegar a mirar a RLS. É a
-- trampa 1 do documento, e xa custou unha sesión en Universo.
do $$
declare t text;
begin
  foreach t in array array['obs_competicions','obs_acceso','obs_persoas','obs_sesions',
                           'obs_partidos','obs_impros','obs_impro_persoas','obs_metricas',
                           'obs_eventos','obs_notas'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
-- `anon` non recibe nada: isto non se ve sen conta.


-- ═══ COMPROBACIÓN ══════════════════════════════════════════════════
-- select table_name from information_schema.tables
--  where table_schema='public' and table_name like 'obs_%' order by 1;   -- 10 filas
--
-- select tablename, policyname, cmd from pg_policies
--  where tablename like 'obs_%' order by tablename, policyname;
--
-- select table_name, grantee from information_schema.role_table_grants
--  where table_name like 'obs_%' and grantee='authenticated' group by 1,2;
