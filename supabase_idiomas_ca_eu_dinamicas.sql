-- ImproApp · catalán e éuscaro no xerador, e dinámicas en todos os idiomas.
-- Xa aplicado en `cousas` o 01/01/2027. Só engade columnas: pódese repetir.
alter table public.estimulos add column if not exists texto_ca text;
alter table public.estimulos add column if not exists texto_eu text;
alter table public.categorias add column if not exists nome_ca text;
alter table public.categorias add column if not exists nome_eu text;
-- { "gl": { "n": nome, "d": descrición, "o": obxectivo, "p": [pasos], "v": [variantes] }, … }
alter table public.dinamicas add column if not exists i18n jsonb not null default '{}'::jsonb;
-- { "gl": "Quecemento", "ca": "Escalfament", … }
alter table public.dinamicas_tipos add column if not exists nomes jsonb not null default '{}'::jsonb;
