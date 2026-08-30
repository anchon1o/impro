-- ═══════════════════════════════════════════════════════════════════
-- supabase_universo_restaurar.sql
--
-- Devolve á táboa `universo` as 27 fichas do catálogo orixinal.
--
-- ⚠️ NON É UN «SEED» COMO O VELLO. Non borra nada, non actualiza nada e
-- pódese executar as veces que faga falta. Cada ficha entra SÓ se non
-- hai xa unha co mesmo nome, así que non pisa nin as que creaches ti á
-- man nin as correccións que lles fixeses.
--
-- ⚠️ E NON TE FÍES DE `supabase_universo_seed.sql`, o vello: empeza cun
-- `delete from universo where user_id is null and verificado = true` e
-- despois peta ao inserir en `verificado`, que hoxe é unha columna
-- XERADA. Borra primeiro e falla despois. Bórrao ou márcao.
--
-- ── DE ONDE SAEN ESTES DATOS ───────────────────────────────────────
-- De `UNIVERSO_DATA` en `src/datos.js`, que é onde estiveron sempre.
-- Convertidos ao esquema de hoxe:
--   · `verificado` → `estado = 'publicada'` (aquela é xerada)
--   · `web`        → dentro de `ligazons` (jsonb)
--   · `tags`       → jsonb, non text[]
--
-- Executar no SQL Editor.
-- ═══════════════════════════════════════════════════════════════════

insert into public.universo (tipo, nome, pais, cidade, descricion, tags, logo, ligazons, estado, user_id)
select v.tipo, v.nome, v.pais, v.cidade, v.descricion, v.tags, v.logo, v.ligazons, 'publicada', null
from (values
  ('compañía', 'Improvisual Project', '🇨🇴', 'Bogotá, Colombia', 'Compañía con máis de 12 anos de traxectoria, creadora do long form «Trilogía del error» (2013), estreado no festival «Mendoza te improvisa» e presentado en Córdoba, Buenos Aires, Lima, Arequipa, Cusco, Bogotá e Barcelona. Tamén imparte formación en habilidades brandas para empresas.', '["long form","colombia","formación","xira internacional"]'::jsonb, '🎭', jsonb_build_object('web','improvisualproject.com')),
  ('compañía', 'Loose Moose Theatre', '🇨🇦', 'Calgary, Canadá', 'Fundada por Keith Johnstone, creador do Theatresports e do Maestro. Un dos centros de impro máis influentes do mundo.', '["theatresports","johnstone","formato"]'::jsonb, '🫎', jsonb_build_object('web','loosemoose.com')),
  ('compañía', 'The Second City', '🇺🇸', 'Chicago, EUA', 'A compañía de impro e sketch máis famosa do mundo. Alumni: Tina Fey, Steve Carell, Bill Murray, Amy Poehler.', '["sketch","longform","comedy"]'::jsonb, '🎭', jsonb_build_object('web','secondcity.com')),
  ('compañía', 'Upright Citizens Brigade', '🇺🇸', 'Nueva York/LA, EUA', 'Escola e teatro fundado por Amy Poehler. Referente do formato Harold e o longform en NY.', '["harold","longform","UCB"]'::jsonb, '🎪', jsonb_build_object('web','ucbtheatre.com')),
  ('compañía', 'iO Theater', '🇺🇸', 'Chicago, EUA', 'Fundado por Del Close e Charna Halpern. Creadores do Harold. A escola máis influente do longform.', '["harold","Del Close","longform"]'::jsonb, '🎬', jsonb_build_object('web','ioimprov.com')),
  ('escola', 'Loose Moose School', '🇨🇦', 'Calgary, Canadá', 'A escola orixinal de Keith Johnstone. Forma a facilitadores e actores en todo o mundo.', '["escola","johnstone","formación"]'::jsonb, '📚', jsonb_build_object('web','loosemoose.com')),
  ('escola', 'Second City Training Centre', '🇺🇸', 'Chicago/Toronto', 'Programa de formación do Second City. Un dos máis reputados do mundo para actores de comedia.', '["escola","formación","sketch"]'::jsonb, '🎓', jsonb_build_object('web','secondcity.com/training')),
  ('persoa', 'Keith Johnstone', '🇬🇧', 'Calgary (orixe: UK)', 'O pai do impro moderno. Creou o Theatresports, o Maestro e os conceptos de status e oferta/bloqueo. Autor de ''Impro'' e ''Impro for Storytellers''.', '["fundador","teórico","Theatresports"]'::jsonb, '👴', jsonb_build_object('web','keithjohnstone.com')),
  ('persoa', 'Del Close', '🇺🇸', 'Chicago, EUA', 'Co-creador do Harold con Charna Halpern. Influencia central en toda a tradición do longform americano.', '["Harold","longform","iO"]'::jsonb, '🎭', '{}'::jsonb),
  ('persoa', 'Viola Spolin', '🇺🇸', 'Chicago, EUA', 'Pioneira do impro teatral. Creou os ''Theater Games'', base de todo o impro moderno. Nai de Paul Sills, fundador do Second City.', '["pioneira","theater games","orixe"]'::jsonb, '👩', '{}'::jsonb),
  ('persoa', 'Charna Halpern', '🇺🇸', 'Chicago, EUA', 'Co-fundadora do iO Theater con Del Close. Impulsora do longform e do Harold. Autora de ''Truth in Comedy''.', '["Harold","iO","longform"]'::jsonb, '👩‍🎭', jsonb_build_object('web','iochicago.com')),
  ('persoa', 'Paul Sills', '🇺🇸', 'Chicago, EUA', 'Fundador do Second City, fillo de Viola Spolin. Levou os Theater Games ao escenario profesional.', '["fundador","Second City","theater games"]'::jsonb, '🎭', '{}'::jsonb),
  ('persoa', 'Amy Poehler', '🇺🇸', 'Nueva York, EUA', 'Cofundadora do Upright Citizens Brigade, figura clave en popularizar o longform na cultura mainstream.', '["UCB","longform","fundadora"]'::jsonb, '🎤', '{}'::jsonb),
  ('persoa', 'Tina Fey', '🇺🇸', 'Chicago, EUA', 'Alumna e logo directora artística do Second City, referente de como o impro alimenta a escritura de comedia.', '["Second City","comedia","escritura"]'::jsonb, '✍️', '{}'::jsonb),
  ('compañía', 'Impromadrid Teatro', '🇪🇸', 'Madrid, España', 'Compañía fundada en 1999 na Liga de Improvisación Madrileña. Máis de 15 producións propias e xiras por 15 países. Organizadora do FESTIM.', '["España","Madrid","FESTIM"]'::jsonb, '🎭', jsonb_build_object('web','impromadrid.com')),
  ('festival', 'FESTIM', '🇪🇸', 'Madrid, España', 'Festival Internacional de Improvisación Teatral de Madrid, organizado por Impromadrid Teatro. O único festival internacional de impro de España, con apoio da Comunidade de Madrid.', '["festival","España","internacional"]'::jsonb, '🎉', jsonb_build_object('web','impromadrid.com')),
  ('compañía', 'Impro Impar', '🇪🇸', 'Madrid, España', 'Compañía e escola fundada en 2008. Espectáculos propios como ''En Plan Improvisado'' e ''7 Words'', ademais de formación regular.', '["España","Madrid","escola"]'::jsonb, '🎭', jsonb_build_object('web','improimpar.com')),
  ('escola', 'ImproCafé', '🇪🇸', 'Madrid, España', 'Escola madrileña con mostras públicas ao final de cada trimestre e shows semanais de alumnos en La Escalera de Jacob.', '["España","Madrid","escola"]'::jsonb, '☕', jsonb_build_object('web','improcafe.es')),
  ('compañía', 'WIT Impro', '🇪🇸', 'Madrid, España', 'Escola e teatro de impro madrileño con niveis de iniciación a avanzado e laboratorio de creación de formatos propios.', '["España","Madrid","escola"]'::jsonb, '🎪', jsonb_build_object('web','vivirsinguion.com')),
  ('compañía', 'Los Duguis', '🇪🇸', 'A Coruña, Galicia', 'Compañía coruñesa de impro con longa traxectoria, shows regulares e participación no Campionato Galego de Improvisación. Con Oswaldo Digón e Marita Martínez entre os seus membros.', '["Galicia","A Coruña","veterana"]'::jsonb, '🎭', '{}'::jsonb),
  ('compañía', 'Improperio', '🇪🇸', 'Vigo, Galicia', 'Compañía viguesa de improvisación teatral, participante habitual do Campionato Galego de Improvisación (IMPROFIGHTERS!).', '["Galicia","Vigo"]'::jsonb, '🎭', '{}'::jsonb),
  ('compañía', 'The Momento', '🇪🇸', 'Santiago de Compostela, Galicia', 'Compañía compostelá de impro, participante do Campionato Galego de Improvisación e de mostras organizadas polo Centro Dramático Galego.', '["Galicia","Santiago"]'::jsonb, '🎭', '{}'::jsonb),
  ('compañía', 'Improversados', '🇪🇸', 'Santiago de Compostela, Galicia', 'Compañía compostelá con shows mensuais itinerantes por distintos puntos de Galicia (Santiago, Coruña, Lugo...). Xestiona a escola Subterránea.', '["Galicia","Santiago","escola propia"]'::jsonb, '📖', '{}'::jsonb),
  ('escola', 'Subterránea', '🇪🇸', 'Santiago de Compostela, Galicia', 'Escola de improvisación teatral e musical creada por Improversados, con formación para profesionais e afeccionados.', '["Galicia","escola","musical"]'::jsonb, '🏫', '{}'::jsonb),
  ('festival', 'IMPROFIGHTERS!', '🇪🇸', 'Santiago de Compostela, Galicia', 'Campionato Galego de Improvisación Teatral. Parellas de improvisadores de distintas compañías galegas compiten en formato de combate por parellas.', '["Galicia","campionato","competición"]'::jsonb, '🏆', '{}'::jsonb),
  ('escola', 'F!T — Formación en Improvisación Teatral', '🇪🇸', 'Santiago de Compostela, Galicia', 'Único programa formativo universitario de impro en Europa. Organizado pola Xunta de Galicia e a USC na Cidade da Cultura, con estudantes internacionais cada verán.', '["Galicia","universitario","internacional"]'::jsonb, '🎓', '{}'::jsonb),
  ('persoa', 'Antón Coucheiro', '🇪🇸', 'Santiago de Compostela, Galicia', 'Actor e director, un dos responsables do programa F!T e docente de dramaturxia da impro en Galicia.', '["Galicia","docente","director"]'::jsonb, '👨‍🏫', '{}'::jsonb)
) as v(tipo, nome, pais, cidade, descricion, tags, logo, ligazons)
-- ⚠️ A rede: compárase sen maiúsculas e sen espazos sobrantes, igual
-- que fai o importador de Admin. «As Teimas » e «as teimas» son a
-- mesma ficha, e crear as dúas é peor que non crear ningunha.
where not exists (
  select 1 from public.universo u
   where lower(btrim(u.nome)) = lower(btrim(v.nome))
);


-- ═══ COMPROBACIÓN ══════════════════════════════════════════════════
-- Cantas hai agora, e de que tipo:
--
--   select tipo, count(*) from public.universo group by tipo order by 2 desc;
--
-- Deben estar as 27 do catálogo máis as túas. E ningunha nunha
-- categoría que non exista:
--
--   select u.tipo, count(*) from public.universo u
--    where not exists (select 1 from public.universo_categorias c where c.id = u.tipo)
--    group by u.tipo;
