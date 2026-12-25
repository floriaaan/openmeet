-- File d'attente de la recherche : la base note ce qui change, le serveur du site le transmet à Meilisearch.
-- Une panne du moteur de recherche ne bloque donc jamais une écriture, et rien n'est perdu.
create table private.search_queue (
  seq bigint generated always as identity primary key,
  kind text not null,
  item_id uuid not null
);

create function private.queue_search() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.search_queue (kind, item_id) values (tg_table_name, coalesce(new.id, old.id));
  if tg_table_name = 'groups' and tg_op = 'UPDATE' then
    insert into private.search_queue (kind, item_id) select 'events', id from public.events where group_id = new.id;
  end if;
  return null;
end $$;
create trigger queue_search after insert or delete or update of name, description, category_id, tags, location_label, is_private on public.groups
  for each row execute function private.queue_search();
create trigger queue_search after insert or delete or update of name, description, category_id, starts_at, location_label, is_private on public.events
  for each row execute function private.queue_search();

-- « doc » est vide pour ce qui est effacé ou privé : le serveur retire alors la fiche du moteur.
create function public.search_changes(max_items integer) returns table (seq bigint, kind text, item_id uuid, doc jsonb)
language sql stable security definer set search_path = '' as $$
  select q.seq, q.kind, q.item_id, case q.kind
    when 'groups' then (
      select jsonb_build_object('id', g.id, 'name', g.name, 'description', g.description, 'tags', g.tags,
        'category', g.category_id, 'location', g.location_label, 'members', g.member_count)
      from public.groups g where g.id = q.item_id and not g.is_private)
    else (
      select jsonb_build_object('id', e.id, 'name', e.name, 'description', e.description, 'group', g.name,
        'category', e.category_id, 'location', e.location_label, 'starts', extract(epoch from e.starts_at)::bigint)
      from public.events e join public.groups g on g.id = e.group_id where e.id = q.item_id and not e.is_private)
  end
  from private.search_queue q order by q.seq limit max_items;
$$;

create function public.search_done(done bigint[]) returns void
language sql security definer set search_path = '' as $$
  delete from private.search_queue where seq = any (done);
$$;

create function public.search_queue_everything() returns void
language sql security definer set search_path = '' as $$
  insert into private.search_queue (kind, item_id)
  select 'groups', id from public.groups union all select 'events', id from public.events;
$$;

revoke execute on function public.search_changes(integer), public.search_done(bigint[]), public.search_queue_everything()
  from public, anon, authenticated;
grant execute on function public.search_changes(integer), public.search_done(bigint[]), public.search_queue_everything() to service_role;
