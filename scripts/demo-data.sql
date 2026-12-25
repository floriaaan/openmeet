-- Données fictives pour essayer et mesurer le site : 100 groupes, 200 événements.
-- Uniquement pour une base d'essai, voir README.
begin;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
  'demo-' || n || '@test.invalid', '', now(),
  jsonb_build_object('full_name', (array['Camille','Nadia','Yanis','Lou','Inès','Marc','Awa','Hugo','Sofia','Théo'])[1 + n % 10] || ' ' || (array['Durand','Moreau','Petit','Diallo','Garcia','Lefèvre'])[1 + n % 6]),
  now(), now()
from generate_series(1, 30) n;

create temp table demo on commit drop as
select row_number() over () n, id from auth.users where email like 'demo-%@test.invalid';

insert into public.groups (name, description, category_id, tags, location_label, latitude, longitude, is_private, owner_id)
select
  (array['Marcheurs de l''Huisne','Python Sarthe','Lectures du mardi','Jeux sur la table','Cuisine du monde','Chorale des Halles','Photo argentique','Vélo du dimanche','Café polyglotte','Jardin partagé'])[1 + n % 10] || case when n > 10 then ' ' || n else '' end,
  'Un groupe ouvert aux débutants comme aux habitués. On se retrouve une à deux fois par mois, toujours dans un lieu accessible en bus.',
  (array['nature','tech','culture','games','food','music','culture','sport','languages','volunteering'])[1 + n % 10],
  array['débutants', 'gratuit'],
  (array['Le Mans','Rennes','Lyon','Nantes','Lille'])[1 + n % 5],
  (array[48.0061, 48.1173, 45.7640, 47.2184, 50.6292])[1 + n % 5], (array[0.1996, -1.6778, 4.8357, -1.5536, 3.0573])[1 + n % 5],
  n % 10 = 9, (select id from demo where demo.n = 1 + g.n % 30)
from generate_series(0, 99) as g(n);

insert into public.group_members (group_id, user_id)
select g.id, d.id from public.groups g join demo o on o.id = g.owner_id join demo d on (d.n * 7 + length(g.slug)) % 4 = 0
on conflict do nothing;

insert into public.events (group_id, host_id, name, description, category_id, starts_at, ends_at, time_zone, location_label, latitude, longitude)
select id, owner_id,
  (array['Balade au bord de l''eau','Premiers pas en Python','Un roman, dix avis','Soirée jeux de société','Atelier pain au levain','Répétition ouverte','Sortie photo de nuit','Boucle de 40 km','Conversation en espagnol','Plantation de printemps'])[1 + n % 10],
  E'Rendez-vous dix minutes avant le début. Venez comme vous êtes.\n\nPrévoyez de l''eau et de bonnes chaussures.',
  category_id, date_trunc('day', now()) + (1 + n % 45) * interval '1 day' + (9 + n % 11) * interval '1 hour',
  date_trunc('day', now()) + (1 + n % 45) * interval '1 day' + (11 + n % 11) * interval '1 hour',
  'Europe/Paris', location_label, latitude, longitude
from (select g.*, row_number() over (order by g.slug, r) as n from public.groups g join demo o on o.id = g.owner_id cross join generate_series(1, 2) r) x;

insert into public.event_participants (event_id, user_id)
select e.id, m.user_id from public.events e join public.group_members m using (group_id) join demo d on d.id = m.user_id
where (d.n + length(e.slug)) % 2 = 0;
commit;
