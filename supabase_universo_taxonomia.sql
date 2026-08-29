-- ═══════════════════════════════════════════════════════════════════
-- supabase_universo_taxonomia.sql
--
-- Simplifica as categorías de Universo Impro a sete:
--   PERSOA · COMPAÑÍA · ESCOLA · FESTIVAL · PROXECTO · ESPECTÁCULO · ESPAZO
--
--   · «Colectivo» desaparece como categoría → pasa a COMPAÑÍA e queda
--     como etiqueta.
--   · «Garito» desaparece como categoría → pasa a ESPAZO e queda como
--     etiqueta. (Distinguilos foi unha decisión de _mapa.sql que na
--     práctica non se sostén: un café que programa impro e unha sala
--     propia son o mesmo tipo de cousa para quen busca onde ir.)
--   · «Espectáculo» é nova, sobre a plantilla `proxecto`, que xa ten
--     autoría, dirección, elenco, produción, estrea, duración e onde se
--     presentou. Un espectáculo non precisa plantilla propia.
--
-- Executar no SQL Editor. Idempotente: pódese correr as veces que faga
-- falta. NON borra ningunha ficha nin baleira ningún campo.
--
-- Requisitos previos: supabase_universo_modelo.sql e _grants.sql
-- ═══════════════════════════════════════════════════════════════════


-- ── 1. As categorías que faltan ────────────────────────────────────
-- ⚠️ Os `id` levan til, coma os que xa hai. Sementar 'compañia' sen til
-- creou no seu día unha categoría duplicada (está anotado en
-- _modelo.sql). 'espectáculo' vai igual.

insert into public.universo_categorias (id, nome, emoji, plantilla, orde, descricion) values
  ('espectáculo', 'Espectáculo', '🎬', 'proxecto', 60,
   'Obras e propostas escénicas concretas que se representan ante público.')
on conflict (id) do nothing;


-- ── 2. Reordenar e poñer ao día as descricións ─────────────────────
-- `update` e non `upsert`: se xa lles cambiaches o emoji ou o nome desde
-- Admin, non quero pisarcho. Só toco orde e descrición.

update public.universo_categorias set orde = 10 where id = 'persoa';
update public.universo_categorias set orde = 20 where id = 'compañía';
update public.universo_categorias set orde = 30 where id = 'escola';
update public.universo_categorias set orde = 40 where id = 'festival';
update public.universo_categorias set orde = 50 where id = 'proxecto';
update public.universo_categorias set orde = 60 where id = 'espectáculo';
update public.universo_categorias set orde = 70 where id = 'espazo';

update public.universo_categorias
   set descricion = 'Persoas vinculadas á impro: intérpretes, docentes, dirección, creación, música, técnica.'
 where id = 'persoa';

update public.universo_categorias
   set descricion = 'Grupos estables que crean e representan espectáculos.'
 where id = 'compañía';

-- ⚠️ Dicía «Iniciativas, formatos e espectáculos concretos». Agora os
-- espectáculos teñen categoría propia e Proxecto é o caixón do resto.
update public.universo_categorias
   set descricion = 'Redes, revistas, plataformas e iniciativas que non son compañía, escola, festival nin espectáculo.'
 where id = 'proxecto';

update public.universo_categorias
   set descricion = 'Calquera lugar físico: teatros, salas, auditorios, centros culturais, cafés, bares.'
 where id = 'espazo';


-- ── 3. Mover as fichas ANTES de borrar nada ────────────────────────
-- ⚠️ Esta orde non é opcional. `borrarCategoria()` do cliente négase a
-- borrar unha categoría con fichas dentro, e con razón: deixaría fichas
-- orfas cunha categoría que xa non existe. Aquí faise igual, á man.
--
-- ⚠️ E `tags` é JSONB, non text[]. `array_append` non vale.

-- Colectivo → Compañía, conservando a información na etiqueta.
update public.universo
   set tags = coalesce(tags, '[]'::jsonb) || '["colectivo"]'::jsonb
 where tipo = 'colectivo'
   and not (coalesce(tags, '[]'::jsonb) @> '["colectivo"]'::jsonb);

update public.universo set tipo = 'compañía' where tipo = 'colectivo';

-- Garito → Espazo, igual.
update public.universo
   set tags = coalesce(tags, '[]'::jsonb) || '["garito"]'::jsonb
 where tipo = 'garito'
   and not (coalesce(tags, '[]'::jsonb) @> '["garito"]'::jsonb);

update public.universo set tipo = 'espazo' where tipo = 'garito';

-- Formato → Espectáculo, por se chegou a existir.
update public.universo set tipo = 'espectáculo' where tipo = 'formato';


-- ── 4. Agora si, fóra as vellas ────────────────────────────────────
-- Con rede: só se borran se de verdade non quedou ninguén dentro. Se
-- quedase algunha ficha, prefiro que a categoría siga aí a que a ficha
-- desapareza do filtro.

delete from public.universo_categorias c
 where c.id in ('colectivo', 'garito', 'formato')
   and not exists (select 1 from public.universo u where u.tipo = c.id);


-- ═══ COMPROBACIÓN ══════════════════════════════════════════════════
-- Deben saír exactamente sete, nesta orde:
--
--   select id, nome, emoji, plantilla, orde from public.universo_categorias
--    where activa order by orde;
--
-- E isto debe devolver CERO filas. Se devolve algunha, hai fichas
-- nunha categoría que xa non existe e non se borrou por iso:
--
--   select u.tipo, count(*) from public.universo u
--    where not exists (select 1 from public.universo_categorias c where c.id = u.tipo)
--    group by u.tipo;
