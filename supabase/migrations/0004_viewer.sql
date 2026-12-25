-- La personne connectée, en une seule requête par page. Remplace my_account_state.
drop function public.my_account_state();

create function public.viewer() returns table (id uuid, full_name text, avatar_path text, is_admin boolean, unread_count bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.avatar_path, private.is_admin(),
    (select count(*) from public.notifications n where n.user_id = p.id and n.read_at is null)
  from public.profiles p where p.id = (select auth.uid());
$$;
revoke execute on function public.viewer() from public, anon;
grant execute on function public.viewer() to authenticated;
