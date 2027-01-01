-- ═══════════════════════════════════════════════════════════════════
-- supabase_grupos_2026_12.sql · ImproApp · Grupos de verdade
-- ═══════════════════════════════════════════════════════════════════
-- Ata agora un grupo era unha etiqueta privada cunha lista de nomes
-- escritos a man: ninguén máis podía entrar. Agora:
--   · un grupo ten MEMBROS con conta (grupo_membros)
--   · público (entra quen queira) ou privado (con contrasinal)
--   · crear ata 10 grupos; estar en ata 100
--   · o que se asigna a un grupo (escaletas, planos, seleccións de son)
--     velo todo o grupo; editalo, só quen o creou
--   · admin entra en todos
--
-- ⚠️ grupos.id pasa de text a uuid. As columnas grupo_id de escaletas,
-- planos e son_* xa eran uuid, e os ids de grupo eran texto de 8
-- caracteres (UID()): asignar unha escaleta a un grupo fallaba sempre.
-- A táboa tiña 0 filas, así que o cambio non perde nada.
-- ═══════════════════════════════════════════════════════════════════

-- 1 ─ grupos: id uuid e campos novos
alter table public.grupos alter column id drop default;
alter table public.grupos alter column id type uuid
  using (case when id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then id::uuid else gen_random_uuid() end);
alter table public.grupos alter column id set default gen_random_uuid();
alter table public.grupos add column if not exists publico boolean not null default false;
alter table public.grupos add column if not exists descricion text;
alter table public.grupos add column if not exists ten_contrasinal boolean not null default false;
alter table public.grupos alter column user_id set default auth.uid();

-- 2 ─ membros
create table if not exists public.grupo_membros (
  grupo_id   uuid not null references public.grupos(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  rol        text not null default 'membro' check (rol in ('dono','membro')),
  created_at timestamptz not null default now(),
  primary key (grupo_id, user_id)
);
create index if not exists grupo_membros_user on public.grupo_membros(user_id);
alter table public.grupo_membros enable row level security;

-- O contrasinal NON vai en `grupos`: calquera que lea o grupo levaría
-- o hash. Vai aparte, sen políticas: só o tocan as funcións.
create table if not exists public.grupo_segredos (
  grupo_id         uuid primary key references public.grupos(id) on delete cascade,
  contrasinal_hash text not null
);
alter table public.grupo_segredos enable row level security;
revoke all on public.grupo_segredos from anon, authenticated;

-- 3 ─ funcións de apoio
create or replace function public.es_membro_grupo(p_grupo uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.grupo_membros
                  where grupo_id = p_grupo and user_id = auth.uid());
$$;

-- Ao crear: límite de 10 por persoa (admin sen límite) e quen crea
-- entra como dono.
create or replace function public.grupos_antes_crear()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := coalesce(new.user_id, auth.uid());
  if not public.is_admin() and
     (select count(*) from public.grupos where user_id = new.user_id) >= 10 then
    raise exception 'limite_grupos_creados' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.grupos_despois_crear()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.grupo_membros (grupo_id, user_id, rol)
  values (new.id, new.user_id, 'dono')
  on conflict (grupo_id, user_id) do update set rol = 'dono';
  return new;
end $$;

drop trigger if exists grupos_antes_crear on public.grupos;
create trigger grupos_antes_crear before insert on public.grupos
  for each row execute function public.grupos_antes_crear();
drop trigger if exists grupos_despois_crear on public.grupos;
create trigger grupos_despois_crear after insert on public.grupos
  for each row execute function public.grupos_despois_crear();
revoke all on function public.grupos_antes_crear()   from public, anon, authenticated;
revoke all on function public.grupos_despois_crear() from public, anon, authenticated;

-- 4 ─ políticas de grupos
drop policy if exists grupos_select on public.grupos;
drop policy if exists grupos_write  on public.grupos;
drop policy if exists grupos_update on public.grupos;
drop policy if exists grupos_delete on public.grupos;
create policy grupos_select on public.grupos for select
  using (publico or user_id = auth.uid() or public.es_membro_grupo(id) or public.is_admin());
create policy grupos_insert on public.grupos for insert
  with check (user_id = auth.uid());
create policy grupos_update on public.grupos for update
  using (user_id = auth.uid() or public.is_admin());
create policy grupos_delete on public.grupos for delete
  using (user_id = auth.uid() or public.is_admin());
grant select, insert, update, delete on public.grupos to authenticated;

drop policy if exists grupo_membros_select on public.grupo_membros;
drop policy if exists grupo_membros_sair   on public.grupo_membros;
create policy grupo_membros_select on public.grupo_membros for select
  using (user_id = auth.uid() or public.es_membro_grupo(grupo_id) or public.is_admin());
-- Entrar só polas funcións (comproban contrasinal e límites). Saír, si
-- directo: a propia fila, se non es dono.
create policy grupo_membros_sair on public.grupo_membros for delete
  using ((user_id = auth.uid() and rol <> 'dono')
         or exists (select 1 from public.grupos g where g.id = grupo_id and g.user_id = auth.uid())
         or public.is_admin());
grant select, delete on public.grupo_membros to authenticated;

-- 5 ─ RPC
-- Os meus grupos, co meu rol e cantos membros ten cada un.
create or replace function public.grupos_meus()
returns table (id uuid, nombre text, color text, descricion text, publico boolean,
               ten_contrasinal boolean, user_id uuid, created_at timestamptz,
               miembros jsonb, rol text, n_membros bigint)
language sql stable security definer set search_path = public as $$
  select g.id, g.nombre, g.color, g.descricion, g.publico, g.ten_contrasinal,
         g.user_id, g.created_at, coalesce(g.miembros, '[]'::jsonb), m.rol,
         (select count(*) from public.grupo_membros x where x.grupo_id = g.id)
    from public.grupos g
    join public.grupo_membros m on m.grupo_id = g.id and m.user_id = auth.uid()
   order by g.created_at;
$$;

-- Buscar grupos para entrar (públicos e privados; dos privados non se
-- ve nada máis ca o nome e que levan contrasinal).
create or replace function public.grupos_buscar(p_texto text default '')
returns table (id uuid, nombre text, color text, descricion text, publico boolean,
               ten_contrasinal boolean, n_membros bigint, son_membro boolean)
language sql stable security definer set search_path = public as $$
  select g.id, g.nombre, g.color,
         case when g.publico then g.descricion end,
         g.publico, g.ten_contrasinal,
         (select count(*) from public.grupo_membros x where x.grupo_id = g.id),
         public.es_membro_grupo(g.id)
    from public.grupos g
   where (g.publico or g.ten_contrasinal)
     and (coalesce(p_texto, '') = '' or g.nombre ilike '%' || p_texto || '%')
   order by g.nombre
   limit 50;
$$;

-- Devolve: ok · xa · non_existe · contrasinal · pechado · limite · sen_conta
create or replace function public.grupo_unirse(p_grupo uuid, p_contrasinal text default null)
returns text language plpgsql security definer set search_path = public as $$
declare g public.grupos; h text;
begin
  if auth.uid() is null then return 'sen_conta'; end if;
  select * into g from public.grupos where id = p_grupo;
  if not found then return 'non_existe'; end if;
  if public.es_membro_grupo(p_grupo) then return 'xa'; end if;
  if (select count(*) from public.grupo_membros where user_id = auth.uid()) >= 100 then
    return 'limite';
  end if;
  if not g.publico and not public.is_admin() then
    select contrasinal_hash into h from public.grupo_segredos where grupo_id = p_grupo;
    if h is null then return 'pechado'; end if;
    if p_contrasinal is null or extensions.crypt(p_contrasinal, h) <> h then return 'contrasinal'; end if;
  end if;
  insert into public.grupo_membros (grupo_id, user_id) values (p_grupo, auth.uid());
  return 'ok';
end $$;

-- Só quen creou o grupo. Baleiro = quitar o contrasinal.
create or replace function public.grupo_contrasinal(p_grupo uuid, p_contrasinal text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.grupos where id = p_grupo
                  and (user_id = auth.uid() or public.is_admin())) then
    return false;
  end if;
  if coalesce(btrim(p_contrasinal), '') = '' then
    delete from public.grupo_segredos where grupo_id = p_grupo;
    update public.grupos set ten_contrasinal = false where id = p_grupo;
  else
    insert into public.grupo_segredos (grupo_id, contrasinal_hash)
    values (p_grupo, extensions.crypt(p_contrasinal, extensions.gen_salt('bf')))
    on conflict (grupo_id) do update set contrasinal_hash = excluded.contrasinal_hash;
    update public.grupos set ten_contrasinal = true where id = p_grupo;
  end if;
  return true;
end $$;

-- Membros con nome (perfis non se pode ler entre persoas por RLS).
create or replace function public.grupo_membros_lista(p_grupo uuid)
returns table (user_id uuid, nome text, rol text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(nullif(p.nome, ''), split_part(p.email, '@', 1)), m.rol, m.created_at
    from public.grupo_membros m
    left join public.perfis p on p.id = m.user_id
   where m.grupo_id = p_grupo
     and (public.es_membro_grupo(p_grupo) or public.is_admin())
   order by (m.rol = 'dono') desc, m.created_at;
$$;

revoke all on function public.es_membro_grupo(uuid)            from public, anon;
revoke all on function public.grupos_meus()                     from public, anon;
revoke all on function public.grupos_buscar(text)               from public, anon;
revoke all on function public.grupo_unirse(uuid, text)          from public, anon;
revoke all on function public.grupo_contrasinal(uuid, text)     from public, anon;
revoke all on function public.grupo_membros_lista(uuid)         from public, anon;
grant execute on function public.es_membro_grupo(uuid)          to authenticated;
grant execute on function public.grupos_meus()                  to authenticated;
grant execute on function public.grupos_buscar(text)            to authenticated;
grant execute on function public.grupo_unirse(uuid, text)       to authenticated;
grant execute on function public.grupo_contrasinal(uuid, text)  to authenticated;
grant execute on function public.grupo_membros_lista(uuid)      to authenticated;

-- 6 ─ Compartir co grupo: LER si, EDITAR non (segue sendo só do dono)
drop policy if exists escaletas_ler_grupo on public.escaletas;
create policy escaletas_ler_grupo on public.escaletas for select
  using (grupo_id is not null and public.es_membro_grupo(grupo_id));

drop policy if exists planos_ler_grupo on public.planos;
create policy planos_ler_grupo on public.planos for select
  using (grupo_id is not null and public.es_membro_grupo(grupo_id));

drop policy if exists son_col_ler_grupo on public.son_coleccions;
create policy son_col_ler_grupo on public.son_coleccions for select
  using (grupo_id is not null and public.es_membro_grupo(grupo_id));

drop policy if exists son_item_ler_grupo on public.son_coleccion_items;
create policy son_item_ler_grupo on public.son_coleccion_items for select
  using (exists (select 1 from public.son_coleccions c
                  where c.id = son_coleccion_items.coleccion_id
                    and c.grupo_id is not null and public.es_membro_grupo(c.grupo_id)));

-- ═══════════════════════════════════════════════════════════════════
-- 7 ─ CONTAS POR APP (11/12)
-- ═══════════════════════════════════════════════════════════════════
-- O proxecto `cousas` comparte UN sistema de contas entre varias apps
-- (ImproApp, Xōgun…). Antes, calquera rexistro en calquera app creaba
-- un perfil de ImproApp «pendente de aprobar», e unha conta de Xōgun
-- podía entrar en ImproApp.
--   · ImproApp marca os seus rexistros con user_metadata.app='improapp'.
--   · Só eses crean fila en `perfis`. A app bota fóra a quen non a ten.
--   · Ademais queda a marca en app_metadata.apps (esa NON a pode tocar
--     a persoa usuaria), para que outras apps poidan facer o mesmo.
-- ⚠️ Os correos de Xōgun son inventados (usuario@xogun.app) e Xōgun
-- engade sempre ese dominio ao entrar: un correo real de ImproApp non
-- serve alí.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_user_meta_data->>'app', '') = 'improapp' then
    insert into public.perfis (id, email, nome)
    values (new.id, new.email,
            coalesce(nullif(new.raw_user_meta_data->>'nome', ''), split_part(new.email, '@', 1)))
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

-- Marca de app que a persoa usuaria non pode cambiar.
create or replace function public.marcar_app_conta()
returns trigger language plpgsql security definer set search_path = public as $$
declare a text := nullif(new.raw_user_meta_data->>'app', '');
begin
  if a is null and new.email ilike '%@xogun.app' then a := 'xogun'; end if;
  if a is not null then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('apps', jsonb_build_array(a));
  end if;
  return new;
end $$;
revoke all on function public.marcar_app_conta() from public, anon, authenticated;
drop trigger if exists marcar_app_conta on auth.users;
create trigger marcar_app_conta before insert on auth.users
  for each row execute function public.marcar_app_conta();

-- Contas que xa existían: as de Xōgun fóra de `perfis`; o resto, de ImproApp.
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"apps":["xogun"]}'::jsonb
 where email ilike '%@xogun.app';
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"apps":["improapp"]}'::jsonb
 where id in (select id from public.perfis) and email not ilike '%@xogun.app';
delete from public.perfis where email ilike '%@xogun.app' and rol <> 'admin';

-- ═══════════════════════════════════════════════════════════════════
-- 8 ─ NOME DE USUARIO (11/12)
-- ═══════════════════════════════════════════════════════════════════
-- Entrar co correo (leva @) ou co nome de usuario (non leva @). O
-- correo segue sendo o que serve para recuperar o contrasinal.
-- Entrar co usuario faise na función `entrar-usuario` (servidor), que
-- nunca devolve o correo.
alter table public.perfis add column if not exists usuario text;

-- Contas que xa existen: o usuario sae do que vai antes da @.
update public.perfis
   set usuario = left(lower(regexp_replace(split_part(email, '@', 1), '[^a-zA-Z0-9_.-]', '', 'g')), 24)
 where usuario is null;
-- Se algún queda curto ou repetido, engádeselle un número.
update public.perfis p
   set usuario = left(coalesce(nullif(p.usuario, ''), 'usuario'), 18) || '-' || substr(md5(p.id::text), 1, 4)
 where length(coalesce(p.usuario, '')) < 3
    or exists (select 1 from public.perfis o where o.usuario = p.usuario and o.id < p.id);

create unique index if not exists perfis_usuario_unico on public.perfis (usuario);
alter table public.perfis drop constraint if exists perfis_usuario_formato;
alter table public.perfis add constraint perfis_usuario_formato
  check (usuario ~ '^[a-z0-9_.-]{3,24}$') not valid;

create or replace function public.usuario_libre(p_usuario text)
returns boolean language sql stable security definer set search_path = public as $$
  select lower(p_usuario) ~ '^[a-z0-9_.-]{3,24}$'
     and not exists (select 1 from public.perfis where usuario = lower(p_usuario));
$$;
revoke all on function public.usuario_libre(text) from public;
grant execute on function public.usuario_libre(text) to anon, authenticated;

-- O rexistro garda o usuario escollido; se non vale ou xa está
-- collido (dous rexistros á vez), xérase un a partir do correo en vez
-- de facer fallar o rexistro.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare u text;
begin
  if coalesce(new.raw_user_meta_data->>'app', '') <> 'improapp' then return new; end if;
  u := lower(coalesce(new.raw_user_meta_data->>'usuario', ''));
  if u !~ '^[a-z0-9_.-]{3,24}$' or exists (select 1 from public.perfis where usuario = u) then
    u := left(lower(regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9_.-]', '', 'g')), 18)
         || '-' || substr(md5(new.id::text), 1, 4);
  end if;
  insert into public.perfis (id, email, nome, usuario)
  values (new.id, new.email,
          coalesce(nullif(new.raw_user_meta_data->>'nome', ''), split_part(new.email, '@', 1)), u)
  on conflict (id) do nothing;
  return new;
end $$;

-- ⚠️ FURADO: a política de UPDATE só impedía cambiar o propio `rol`.
-- Calquera podía poñer `aprobado = true` na súa fila e aprobarse a si
-- mesma, ou cambiar o `email` co que entra polo nome de usuario. Agora
-- cada persoa só pode tocar o seu nome e o seu usuario.
drop policy if exists perfis_update on public.perfis;
create policy perfis_update on public.perfis for update
  using (public.is_admin() or id = auth.uid())
  with check (
    public.is_admin() or (
      id = auth.uid()
      and rol      is not distinct from (select p.rol      from public.perfis p where p.id = auth.uid())
      and aprobado is not distinct from (select p.aprobado from public.perfis p where p.id = auth.uid())
      and email    is not distinct from (select p.email    from public.perfis p where p.id = auth.uid())
    )
  );

-- 01/01/2027 · a compañía do Universo á que corresponde o grupo
alter table public.grupos add column if not exists universo_id uuid references public.universo(id) on delete set null;
