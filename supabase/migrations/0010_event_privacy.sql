create or replace function private.before_event_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare group_is_private boolean;
begin
  -- « for share » : un groupe rendu privé au même moment attend, ou est relu.
  select is_private into group_is_private from public.groups where id = new.group_id for share;
  if group_is_private then new.is_private := true; end if;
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
