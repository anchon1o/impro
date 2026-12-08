-- ═══════════════════════════════════════════════════════════════════
-- supabase_seguridade_2026_12.sql · ImproApp · decembro 2026
-- ═══════════════════════════════════════════════════════════════════
-- Pódese executar varias veces sen romper nada.
--
-- 1. stats_global estaba SEN RLS: calquera coa clave pública podía
--    modificala ou borrala. Agora lese aberta e só se escribe polas
--    dúas funcións de suma.
-- 2. stats_grupos e ideas_grupo: sen RLS e sen uso na app. Péchanse.
-- 3. favoritos: táboa nova, unha fila por persoa.
-- 4. propostas: máximo 200 caracteres e freo de avalanchas por sala.
-- 5. search_path fixo nas funcións de ImproApp (aviso do panel).
-- ═══════════════════════════════════════════════════════════════════

-- 1 ─ Estatísticas globais
alter table public.stats_global enable row level security;
drop policy if exists stats_global_select on public.stats_global;
create policy stats_global_select on public.stats_global for select using (true);

create or replace function public.increment_stat_cat(p_cat text)
returns void language sql security definer set search_path = public as $$
  update public.stats_global
     set cats  = jsonb_set(coalesce(cats, '{}'::jsonb), array[left(p_cat, 40)],
                 to_jsonb(coalesce((cats ->> left(p_cat, 40))::int, 0) + 1)),
         total = coalesce(total, 0) + 1
   where id = 1;
$$;

create or replace function public.increment_stat_mins(p_mins integer)
returns void language sql security definer set search_path = public as $$
  update public.stats_global
     set mins = coalesce(mins, 0) + greatest(0, least(coalesce(p_mins, 0), 600))
   where id = 1;
$$;

revoke all on function public.increment_stat_cat(text)     from public;
revoke all on function public.increment_stat_mins(integer) from public;
grant execute on function public.increment_stat_cat(text)     to anon, authenticated;
grant execute on function public.increment_stat_mins(integer) to anon, authenticated;

-- 2 ─ Táboas sen uso: RLS sen políticas = ninguén entra pola API
alter table public.stats_grupos enable row level security;
alter table public.ideas_grupo  enable row level security;

-- 3 ─ Favoritos na conta
create table if not exists public.favoritos (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  estimulos   jsonb not null default '[]'::jsonb,
  dinamicas   jsonb not null default '[]'::jsonb,
  actualizado timestamptz not null default now()
);
alter table public.favoritos enable row level security;
drop policy if exists favoritos_propios on public.favoritos;
create policy favoritos_propios on public.favoritos
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- ⚠️ RLS ≠ GRANT (trampa 1 de PROJECT_CONTEXT).
grant select, insert, update, delete on public.favoritos to authenticated;

-- 4 ─ Propostas do público
alter table public.propostas drop constraint if exists propostas_texto_lonx;
alter table public.propostas add constraint propostas_texto_lonx
  check (char_length(btrim(texto)) between 1 and 200) not valid;

create or replace function public.propostas_limite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.propostas
       where sala_code = new.sala_code
         and created_at > now() - interval '1 minute') >= 40 then
    raise exception 'demasiadas propostas nesta sala; agarda un minuto'
      using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.propostas_limite() from public, anon, authenticated;
drop trigger if exists propostas_limite on public.propostas;
create trigger propostas_limite before insert on public.propostas
  for each row execute function public.propostas_limite();

-- 5 ─ search_path fixo
alter function public.handle_new_user() set search_path = public;
alter function public.is_admin()        set search_path = public;
alter function public.is_aprobado()     set search_path = public;
alter function public.universo_touch()  set search_path = public;
alter function public.reportes_touch()  set search_path = public;
alter function public.eventos_touch()   set search_path = public;
alter function public.planos_touch()    set search_path = public;
alter function public.axustes_touch()   set search_path = public;
