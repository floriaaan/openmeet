-- OpenMeet : fonctions de contrôle, déclencheurs et actions.
-- « security definer » contourne les règles d'accès : ces fonctions restent courtes et vérifient l'appelant.

-- ---------- Contrôles réutilisés par les règles d'accès ----------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;

create function private.is_active_member(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group and user_id = (select auth.uid()) and status = 'active'
  );
$$;

create function private.is_organizer(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members
    where group_id = target_group and user_id = (select auth.uid()) and status = 'active' and role = 'organizer'
  );
$$;

create function private.has_admin_access(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.admin_access
    where group_id = target_group and admin_id = (select auth.uid()) and expires_at > now()
  );
$$;

create function private.can_read_group(target_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = target_group and not is_private)
    or private.is_active_member(target_group)
    or private.has_admin_access(target_group);
$$;

create function private.can_read_event(target_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
    where e.id = target_event
      and (not e.is_private or private.is_active_member(e.group_id) or private.has_admin_access(e.group_id))
  );
$$;

create function private.is_conversation_member(target_conversation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation and user_id = (select auth.uid())
  );
$$;

create function private.can_read_message(target_conversation uuid, sent_at timestamptz) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation and user_id = (select auth.uid()) and joined_at <= sent_at
  );
$$;

create function private.shares_group(first_user uuid, second_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members a
    join public.group_members b using (group_id)
    where a.user_id = first_user and b.user_id = second_user and a.status = 'active' and b.status = 'active'
  );
$$;

-- ---------- Outils ----------

create function private.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'authentication_required' using errcode = 'PT401'; end if;
  return uid;
end $$;

create function private.limit_rate(action text, max_hits integer, per interval) returns void
language plpgsql security definer set search_path = '' as $$
declare current_hits integer;
begin
  -- Sans utilisateur (installation, données de test), aucune limite.
  if auth.uid() is null then return; end if;
  insert into private.rate_limits as r (key, window_start, hits)
  values (action || ':' || auth.uid(), now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - per then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - per then now() else r.window_start end
  returning hits into current_hits;
  if current_hits > max_hits then raise exception 'rate_limited' using errcode = 'PT429'; end if;
end $$;

-- Limite par clé libre (adresse IP hachée, e-mail haché), réservée au serveur du site.
create function public.hit_rate_limit(limit_key text, max_hits integer, per_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare current_hits integer;
begin
  delete from private.rate_limits where window_start < now() - interval '1 day';
  insert into private.rate_limits as r (key, window_start, hits)
  values ('server:' || limit_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => per_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => per_seconds) then now() else r.window_start end
  returning hits into current_hits;
  return current_hits <= max_hits;
end $$;

-- Adresse lisible pour le public, impossible à deviner pour le privé.
create function private.make_slug(label text, is_private boolean, target regclass) returns text
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
  taken boolean;
begin
  if is_private then return encode(extensions.gen_random_bytes(16), 'hex'); end if;
  base := btrim(left(btrim(regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary, label)), '[^a-z0-9]+', '-', 'g'), '-'), 60), '-');
  candidate := base;
  loop
    -- « all », « create » et « settings » sont déjà des pages du site.
    if candidate <> '' and candidate not in ('all', 'create', 'settings') then
      execute format('select exists (select 1 from %s where slug = $1)', target) into taken using candidate;
      if not taken then return candidate; end if;
    end if;
    candidate := btrim(base || '-' || encode(extensions.gen_random_bytes(3), 'hex'), '-');
  end loop;
end $$;

-- ---------- Comptes ----------

create function private.on_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), 80), ''),
    'OpenMeet member'));
  insert into public.profile_private (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.on_user_created();

create function public.my_account_state() returns table (is_admin boolean, unread_count bigint)
language sql stable security definer set search_path = '' as $$
  select private.is_admin(),
    (select count(*) from public.notifications where user_id = (select auth.uid()) and read_at is null);
$$;

-- Les groupes qui ont un autre organisateur lui sont confiés ; les autres disparaissent avec le compte.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if private.is_admin() and (select count(*) from public.app_admins) = 1 then
    raise exception 'last_admin' using errcode = 'PT409';
  end if;
  update public.groups g set owner_id = heir.user_id
  from (
    select distinct on (m.group_id) m.group_id, m.user_id from public.group_members m
    where m.role = 'organizer' and m.status = 'active' and m.user_id <> uid
    order by m.group_id, m.created_at
  ) heir
  where g.id = heir.group_id and g.owner_id = uid;
  update public.events e set host_id = g.owner_id
  from public.groups g where g.id = e.group_id and e.host_id = uid and g.owner_id <> uid;
  delete from auth.users where id = uid;
end $$;

-- ---------- Groupes ----------

create function private.before_group_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.limit_rate('group', 10, interval '1 hour');
    new.slug := private.make_slug(new.name, new.is_private, 'public.groups');
    new.member_count := 0;
  else
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger before_group_insert before insert on public.groups
  for each row execute function private.before_group_write();
create trigger before_group_update before update of name, description, category_id, tags, location_label, latitude, longitude, is_private on public.groups
  for each row execute function private.before_group_write();

create function private.after_group_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.group_members (group_id, user_id, role) values (new.id, new.owner_id, 'organizer');
  return null;
end $$;
create trigger after_group_insert after insert on public.groups
  for each row execute function private.after_group_insert();

create function private.after_group_made_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.events set is_private = true where group_id = new.id and not is_private;
  return null;
end $$;
create trigger after_group_made_private after update of is_private on public.groups
  for each row when (new.is_private and not old.is_private) execute function private.after_group_made_private();

create function private.count_members() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(new.group_id, old.group_id);
begin
  update public.groups set member_count =
    (select count(*) from public.group_members where group_id = target and status = 'active')
  where id = target;
  -- Quitter un groupe ferme aussi l'accès à ses événements privés.
  if tg_op = 'DELETE' then
    delete from public.event_participants p using public.events e
    where p.event_id = e.id and e.group_id = target and e.is_private and p.user_id = old.user_id;
  end if;
  return null;
end $$;
create trigger count_members after insert or update of status or delete on public.group_members
  for each row execute function private.count_members();

-- Ce qu'une personne sans accès peut savoir d'un groupe dont elle a l'adresse : son nom.
create function public.group_teaser(group_slug text) returns table (name text, my_status text)
language sql stable security definer set search_path = '' as $$
  select g.name, m.status from public.groups g
  left join public.group_members m on m.group_id = g.id and m.user_id = (select auth.uid())
  where g.slug = group_slug;
$$;

create function public.join_group(group_slug text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  target public.groups;
  new_status text;
begin
  select * into target from public.groups where slug = group_slug;
  if not found then raise exception 'not_found' using errcode = 'PT404'; end if;
  perform private.limit_rate('join', 60, interval '1 hour');
  new_status := case when target.is_private then 'pending' else 'active' end;
  insert into public.group_members (group_id, user_id, status) values (target.id, uid, new_status)
  on conflict do nothing;
  if found and new_status = 'pending' then
    insert into public.notifications (user_id, kind, actor_id, group_id)
    select user_id, 'group_request', uid, target.id from public.group_members
    where group_id = target.id and role = 'organizer' and status = 'active';
  end if;
  return (select status from public.group_members where group_id = target.id and user_id = uid);
end $$;

create function public.leave_group(target_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if exists (select 1 from public.groups where id = target_group and owner_id = uid) then
    raise exception 'owner_cannot_leave' using errcode = 'PT409';
  end if;
  delete from public.group_members where group_id = target_group and user_id = uid;
end $$;

create function private.require_organizer(target_group uuid) returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if not private.is_organizer(target_group) then raise exception 'forbidden' using errcode = 'PT403'; end if;
  return uid;
end $$;

create function public.accept_member(target_group uuid, target_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_organizer(target_group);
begin
  update public.group_members set status = 'active'
  where group_id = target_group and user_id = target_user and status = 'pending';
  if found then
    insert into public.notifications (user_id, kind, actor_id, group_id)
    values (target_user, 'group_accepted', uid, target_group);
  end if;
end $$;

create function public.remove_member(target_group uuid, target_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_organizer(target_group);
  if exists (select 1 from public.groups where id = target_group and owner_id = target_user) then
    raise exception 'owner_cannot_leave' using errcode = 'PT409';
  end if;
  delete from public.group_members where group_id = target_group and user_id = target_user;
end $$;

create function public.set_member_role(target_group uuid, target_user uuid, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_organizer(target_group);
  if exists (select 1 from public.groups where id = target_group and owner_id = target_user) then
    raise exception 'owner_cannot_leave' using errcode = 'PT409';
  end if;
  update public.group_members set role = new_role
  where group_id = target_group and user_id = target_user and status = 'active';
end $$;

-- Le jeton n'est renvoyé qu'une fois ; la base n'en garde qu'une empreinte.
create function public.create_invite(target_group uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_organizer(target_group);
  token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  perform private.limit_rate('invite', 30, interval '1 hour');
  delete from public.group_invites where expires_at < now();
  insert into public.group_invites (group_id, token_hash, created_by)
  values (target_group, extensions.digest(token, 'sha256'), uid);
  return token;
end $$;

create function public.accept_invite(token text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  target uuid;
begin
  perform private.limit_rate('accept_invite', 20, interval '1 hour');
  select group_id into target from public.group_invites
  where token_hash = extensions.digest(token, 'sha256') and expires_at > now();
  if not found then raise exception 'not_found' using errcode = 'PT404'; end if;
  insert into public.group_members (group_id, user_id) values (target, uid)
  on conflict (group_id, user_id) do update set status = 'active';
  return (select slug from public.groups where id = target);
end $$;

-- ---------- Événements ----------

create function private.before_event_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select is_private from public.groups where id = new.group_id) then new.is_private := true; end if;
  begin
    perform now() at time zone new.time_zone;
  exception when others then
    raise exception 'invalid_time_zone' using errcode = 'PT400';
  end;
  if tg_op = 'INSERT' then
    perform private.limit_rate('event', 30, interval '1 hour');
    new.slug := private.make_slug(new.name, new.is_private, 'public.events');
    new.participant_count := 0;
  else
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger before_event_insert before insert on public.events
  for each row execute function private.before_event_write();
create trigger before_event_update before update of name, description, category_id, starts_at, ends_at, time_zone, location_label, latitude, longitude, external_url, is_private on public.events
  for each row execute function private.before_event_write();

create function private.after_participation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target uuid := coalesce(new.event_id, old.event_id);
  host uuid;
begin
  update public.events set participant_count =
    (select count(*) from public.event_participants where event_id = target)
  where id = target returning host_id into host;
  if tg_op = 'INSERT' and host <> new.user_id then
    insert into public.notifications (user_id, kind, actor_id, event_id)
    values (host, 'event_participation', new.user_id, target);
  elsif tg_op = 'DELETE' then
    delete from public.notifications
    where kind = 'event_participation' and event_id = target and actor_id = old.user_id;
  end if;
  return null;
end $$;
create trigger after_participation after insert or delete on public.event_participants
  for each row execute function private.after_participation();

-- ---------- Discussion ----------

create function public.start_conversation(member_ids uuid[], first_message text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_user();
  others uuid[];
  conversation uuid;
begin
  select array_agg(distinct m) into others from unnest(member_ids) m where m <> uid;
  if coalesce(cardinality(others), 0) not between 1 and 20 then
    raise exception 'invalid_members' using errcode = 'PT400';
  end if;
  if exists (select 1 from unnest(others) o where not private.shares_group(uid, o)) then
    raise exception 'no_common_group' using errcode = 'PT403';
  end if;
  perform private.limit_rate('conversation', 20, interval '1 hour');
  insert into public.conversations (created_by) values (uid) returning id into conversation;
  insert into public.conversation_members (conversation_id, user_id)
  select conversation, m from unnest(others || uid) m;
  insert into public.messages (conversation_id, sender_id, content) values (conversation, uid, first_message);
  return conversation;
end $$;

create function public.add_conversation_member(target_conversation uuid, target_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if not exists (select 1 from public.conversations where id = target_conversation and created_by = uid)
    or not private.is_conversation_member(target_conversation) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;
  if not private.shares_group(uid, target_user) then
    raise exception 'no_common_group' using errcode = 'PT403';
  end if;
  if (select count(*) from public.conversation_members where conversation_id = target_conversation) >= 21 then
    raise exception 'invalid_members' using errcode = 'PT400';
  end if;
  insert into public.conversation_members (conversation_id, user_id)
  values (target_conversation, target_user) on conflict do nothing;
end $$;

create function public.leave_conversation(target_conversation uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.conversation_members
  where conversation_id = target_conversation and user_id = (select auth.uid());
$$;

create function private.before_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limit_rate('message', 40, interval '1 minute');
  return new;
end $$;
create trigger before_message before insert on public.messages
  for each row execute function private.before_message();

create function private.after_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  insert into public.notifications (user_id, kind, actor_id, conversation_id)
  select user_id, 'message', new.sender_id, new.conversation_id from public.conversation_members
  where conversation_id = new.conversation_id and user_id is distinct from new.sender_id
  on conflict (user_id, conversation_id) where kind = 'message' and read_at is null
  do update set created_at = now(), actor_id = excluded.actor_id;
  return null;
end $$;
create trigger after_message after insert on public.messages
  for each row execute function private.after_message();

-- Les personnes à qui l'on peut écrire : celles d'un groupe commun.
create function public.search_contacts(search text) returns table (id uuid, full_name text, avatar_path text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.avatar_path from public.profiles p
  where p.id <> (select auth.uid())
    and char_length(btrim(search)) >= 2
    and extensions.unaccent('extensions.unaccent'::regdictionary, lower(p.full_name))
      like '%' || replace(replace(replace(extensions.unaccent('extensions.unaccent'::regdictionary, lower(btrim(search))), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    and private.shares_group((select auth.uid()), p.id)
  order by p.full_name limit 10;
$$;

-- ---------- Signalements et administration ----------

create function private.before_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limit_rate('report', 10, interval '1 hour');
  new.message_excerpt := null;
  new.resolved_at := null;
  new.resolved_by := null;
  if new.message_id is not null then
    -- L'admin ne lit pas les discussions : il ne voit que ce message, copié ici.
    select left(m.content, 1000), m.sender_id into new.message_excerpt, new.reported_user_id
    from public.messages m
    where m.id = new.message_id and private.can_read_message(m.conversation_id, m.created_at);
    if new.message_excerpt is null then raise exception 'not_found' using errcode = 'PT404'; end if;
  end if;
  if num_nonnulls(new.group_id, new.event_id, new.reported_user_id) = 0 then
    raise exception 'invalid_report' using errcode = 'PT400';
  end if;
  return new;
end $$;
create trigger before_report before insert on public.reports
  for each row execute function private.before_report();

create function private.require_admin() returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if not private.is_admin() then raise exception 'forbidden' using errcode = 'PT403'; end if;
  return uid;
end $$;

create function public.admin_open_group(target_group uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_admin();
begin
  insert into private.admin_access (admin_id, group_id, expires_at)
  values (uid, target_group, now() + interval '1 hour')
  on conflict (admin_id, group_id) do update set expires_at = excluded.expires_at;
  insert into public.audit_log (actor_id, action, target_table, target_id)
  values (uid, 'open', 'groups', target_group::text);
  return (select slug from public.groups where id = target_group);
end $$;

create function public.admin_resolve_report(report bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_admin();
begin
  update public.reports set resolved_at = now(), resolved_by = uid where id = report and resolved_at is null;
  insert into public.audit_log (actor_id, action, target_table, target_id)
  values (uid, 'resolve', 'reports', report::text);
end $$;

create function public.admin_stats() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'users_last_30_days', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'groups', (select count(*) from public.groups),
    'private_groups', (select count(*) from public.groups where is_private),
    'upcoming_events', (select count(*) from public.events where starts_at > now()),
    'participations', (select count(*) from public.event_participants),
    'open_reports', (select count(*) from public.reports where resolved_at is null),
    'newsletter', (select count(*) from public.newsletter_subscriptions where verified_at is not null),
    'signups_by_week', (
      select json_agg(json_build_object('week', w, 'count', (
        select count(*) from public.profiles where created_at >= w and created_at < w + interval '7 days')) order by w)
      from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '7 days') w),
    'categories', (
      select json_agg(json_build_object('id', c.id, 'groups', (select count(*) from public.groups where category_id = c.id),
        'events', (select count(*) from public.events where category_id = c.id)) order by c.position)
      from public.categories c));
end $$;

-- Toute modification faite par un admin chez quelqu'un d'autre laisse une trace.
create function private.audit_moderation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  affected_group uuid := case when tg_table_name = 'groups' then old.id
    else (to_jsonb(old) ->> 'group_id')::uuid end;
begin
  if auth.uid() is not null and private.is_admin() and not private.is_organizer(affected_group) then
    insert into public.audit_log (actor_id, action, target_table, target_id)
    values (auth.uid(), lower(tg_op), tg_table_name, old.id::text);
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger audit_group before update or delete on public.groups
  for each row execute function private.audit_moderation();
create trigger audit_event before update or delete on public.events
  for each row execute function private.audit_moderation();

-- ---------- Recherche par distance (formule de haversine, rayon terrestre 6371 km) ----------

create function private.distance_km(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
returns double precision language sql immutable set search_path = '' as $$
  select 2 * 6371 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lon2 - lon1) / 2), 2))));
$$;

create function public.groups_nearby(lat double precision, lon double precision, radius_km double precision)
returns setof public.groups language sql stable set search_path = '' as $$
  select * from public.groups where latitude is not null
    and private.distance_km(lat, lon, latitude, longitude) <= radius_km;
$$;

create function public.events_nearby(lat double precision, lon double precision, radius_km double precision)
returns setof public.events language sql stable set search_path = '' as $$
  select * from public.events where latitude is not null
    and private.distance_km(lat, lon, latitude, longitude) <= radius_km;
$$;
