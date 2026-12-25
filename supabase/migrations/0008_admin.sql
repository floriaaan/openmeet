-- Effacement d'un compte, partagé entre la personne elle-même et un admin.
create function private.delete_account(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.groups g set owner_id = heir.user_id
  from (
    select distinct on (m.group_id) m.group_id, m.user_id from public.group_members m
    where m.role = 'organizer' and m.status = 'active' and m.user_id <> target
    order by m.group_id, m.created_at
  ) heir
  where g.id = heir.group_id and g.owner_id = target;
  update public.events e set host_id = g.owner_id
  from public.groups g where g.id = e.group_id and e.host_id = target and g.owner_id <> target;
  delete from auth.users where id = target;
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_user();
begin
  if private.is_admin() and (select count(*) from public.app_admins) = 1 then
    raise exception 'last_admin' using errcode = 'PT409';
  end if;
  perform private.delete_account(uid);
end $$;

create function private.audit(action text, target_table text, target_id text) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, target_table, target_id) values (auth.uid(), action, target_table, target_id);
$$;

create function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  -- Un admin perd d'abord son rôle, ce qui laisse une trace de plus.
  if exists (select 1 from public.app_admins where user_id = target) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;
  perform private.audit('delete', 'profiles', target::text);
  perform private.delete_account(target);
end $$;

-- Répond seulement si le compte existe : l'adresse e-mail n'est jamais renvoyée.
create function public.admin_add(email text) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  perform private.require_admin();
  perform private.limit_rate('admin_add', 20, interval '1 hour');
  select u.id into target from auth.users u where lower(u.email) = lower(btrim(admin_add.email));
  if target is null then raise exception 'not_found' using errcode = 'PT404'; end if;
  insert into public.app_admins (user_id) values (target) on conflict do nothing;
  perform private.audit('add', 'app_admins', target::text);
end $$;

create function public.admin_remove(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  -- Deux retraits simultanés ne doivent pas laisser le site sans admin.
  lock table public.app_admins in share row exclusive mode;
  if (select count(*) from public.app_admins) = 1 then raise exception 'last_admin' using errcode = 'PT409'; end if;
  delete from public.app_admins where user_id = target;
  perform private.audit('remove', 'app_admins', target::text);
end $$;

-- Signalements ouverts d'abord. Pour un contenu privé, l'admin ne voit que son nom.
create function public.admin_reports() returns table (
  id bigint, reason text, details text, message_excerpt text, created_at timestamptz, resolved_at timestamptz,
  reporter_name text, person_id uuid, person_name text, kind text, target_name text, target_slug text, is_private boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return query
    select r.id, r.reason, r.details, r.message_excerpt, r.created_at, r.resolved_at,
      author.full_name, person.id, person.full_name,
      case when r.message_excerpt is not null then 'message' when r.event_id is not null then 'event'
        when r.group_id is not null then 'group' else 'person' end,
      coalesce(e.name, g.name), coalesce(e.slug, g.slug), coalesce(e.is_private, g.is_private, false)
    from public.reports r
    left join public.profiles author on author.id = r.reporter_id
    left join public.profiles person on person.id = r.reported_user_id
    left join public.groups g on g.id = r.group_id
    left join public.events e on e.id = r.event_id
    order by (r.resolved_at is not null), r.id desc limit 100;
end $$;

-- Ouvre pour une heure le groupe privé d'un signalement, avec une trace.
create function public.admin_open_report(report bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare
  target public.reports;
  event public.events;
begin
  perform private.require_admin();
  select * into target from public.reports where id = report;
  if target.event_id is not null then
    select * into event from public.events where id = target.event_id;
    perform public.admin_open_group(event.group_id);
    return '/event/' || event.slug;
  elsif target.group_id is not null then
    return '/group/' || public.admin_open_group(target.group_id);
  end if;
  raise exception 'not_found' using errcode = 'PT404';
end $$;

-- Un admin garde aussi une trace quand il change une annonce.
create function private.audit_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then perform private.audit(lower(tg_op), 'alerts', coalesce(new.id, old.id)::text); end if;
  return null;
end $$;
create trigger audit_alert after insert or update or delete on public.alerts
  for each row execute function private.audit_alert();

revoke execute on all functions in schema private from public, anon;
revoke execute on function private.delete_account(uuid), private.audit(text, text, text) from authenticated;
grant execute on function
  private.is_admin(), private.is_active_member(uuid), private.is_organizer(uuid), private.has_admin_access(uuid),
  private.can_read_group(uuid), private.can_read_event(uuid), private.is_conversation_member(uuid),
  private.can_read_message(uuid, timestamptz),
  private.distance_km(double precision, double precision, double precision, double precision)
to anon, authenticated;

revoke execute on function public.admin_delete_user(uuid), public.admin_add(text), public.admin_remove(uuid),
  public.admin_reports(), public.admin_open_report(bigint) from public, anon;
grant execute on function public.admin_delete_user(uuid), public.admin_add(text), public.admin_remove(uuid),
  public.admin_reports(), public.admin_open_report(bigint) to authenticated;
