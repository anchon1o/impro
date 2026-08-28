-- ═══════════════════════════════════════════════════════════════════
-- AXUSTES GLOBAIS
-- ═══════════════════════════════════════════════════════════════════
-- Preferencias que decide quen administra e que ve TODO O MUNDO. A
-- primeira é a orde da botonera de inicio.
--
-- ⚠️ Unha táboa clave/valor e non unha columna por axuste. Cada axuste
-- novo sería unha migración, e unha migración por cada decisión de
-- interface é o que fai que despois non se cambien. Aquí un axuste novo
-- é unha fila.
--
-- ⚠️ E LECTURA PÚBLICA, escritura só de admin. É o único xeito de que
-- «o resto o vexa como o deixe quen administra»: se a lectura esixise
-- sesión, quen entra sen conta vería outra orde, e a botonera é xusto o
-- primeiro que ve.
--
-- ⚠️ RLS ≠ GRANT: Postgres comproba o permiso da táboa ANTES da
-- política. Sen o `grant`, a política correcta segue dando 42501.
--
-- Idempotente.
-- ═══════════════════════════════════════════════════════════════════

create table if not exists public.axustes_globais (
  clave       text primary key,
  valor       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id) on delete set null
);

alter table public.axustes_globais add column if not exists valor      jsonb default '{}'::jsonb;
alter table public.axustes_globais add column if not exists updated_at timestamptz default now();
alter table public.axustes_globais add column if not exists updated_by uuid;

grant usage on schema public to anon, authenticated;
grant select on public.axustes_globais to anon, authenticated;
grant insert, update, delete on public.axustes_globais to authenticated;

alter table public.axustes_globais enable row level security;

-- Todo o mundo le, tamén sen conta.
do $$ begin
  create policy axustes_ler on public.axustes_globais
    for select to anon, authenticated using (true);
exception when duplicate_object then null; end $$;

-- ⚠️ Escribe só quen ten rol admin en `perfis`. Comprobar contra a
-- táboa e non contra unha lista de correos: unha lista queda vella e
-- ninguén lembra onde estaba.
do $$ begin
  create policy axustes_escribir on public.axustes_globais
    for all to authenticated
    using (exists (select 1 from public.perfis p where p.id = auth.uid() and p.rol = 'admin'))
    with check (exists (select 1 from public.perfis p where p.id = auth.uid() and p.rol = 'admin'));
exception when duplicate_object then null; end $$;

create or replace function public.axustes_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists axustes_touch_trg on public.axustes_globais;
create trigger axustes_touch_trg before update on public.axustes_globais
  for each row execute function public.axustes_touch();
