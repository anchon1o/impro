-- ═══════════════════════════════════════════════════════════════════
-- supabase_avisos_2026_12.sql · ImproApp · aviso ao móbil de contas novas
-- ═══════════════════════════════════════════════════════════════════
-- Ata agora, unha conta nova pendente de aprobar só se vía entrando en
-- Admin. Isto manda un aviso ao móbil cada vez que alguén se rexistra.
--
-- Vai por ntfy.sh: gratis, sen conta nin clave. Instálase a app «ntfy»
-- no móbil e subscríbese a canle de abaixo. Quen non saiba o nome da
-- canle non a pode ler, por iso é longo e aleatorio. ⚠️ O repo é PÚBLICO:
-- a canle real NON vai neste ficheiro. Substitúe PON_AQUI_A_CANLE ao executalo.
--
-- O envío faise desde a base de datos (pg_net), así que funciona aínda
-- que ninguén teña a app aberta. Se ntfy non responde, o rexistro NON
-- falla: pg_net manda en segundo plano.
-- ═══════════════════════════════════════════════════════════════════

create extension if not exists pg_net with schema extensions;

-- Configuración nunha táboa sen políticas: só a le a función.
create table if not exists public.avisos_admin (
  id          int primary key default 1 check (id = 1),
  ntfy_canle  text,
  activo      boolean not null default true
);
alter table public.avisos_admin enable row level security;
revoke all on public.avisos_admin from anon, authenticated;

insert into public.avisos_admin (id, ntfy_canle)
values (1, 'PON_AQUI_A_CANLE')
on conflict (id) do update set ntfy_canle = excluded.ntfy_canle;

create or replace function public.avisar_conta_nova()
returns trigger language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if coalesce(new.aprobado, false) then return new; end if;
  select ntfy_canle into c from public.avisos_admin where id = 1 and activo;
  if c is null then return new; end if;
  perform net.http_post(
    url     := 'https://ntfy.sh/',
    body    := jsonb_build_object(
                 'topic',   c,
                 'title',   'ImproApp · conta nova',
                 'message', coalesce(nullif(new.nome, ''), '—') || ' (' || coalesce(new.email, '?') || ') agarda aprobación.',
                 'tags',    jsonb_build_array('bust_in_silhouette'),
                 'click',   'https://improapp.vercel.app'),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
exception when others then
  -- Un aviso que falla nunca pode impedir que alguén se rexistre.
  return new;
end $$;
revoke all on function public.avisar_conta_nova() from public, anon, authenticated;

drop trigger if exists avisar_conta_nova on public.perfis;
create trigger avisar_conta_nova after insert on public.perfis
  for each row execute function public.avisar_conta_nova();
