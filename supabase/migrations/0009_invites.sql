-- Retirer quelqu'un annule tous les liens du groupe : il pourrait en avoir gardé un.
-- Un organisateur qui part ou perd son rôle n'en laisse aucun derrière lui.
create function private.cancel_invites() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.group_invites
  where group_id = old.group_id
    and (created_by = old.user_id or (tg_op = 'DELETE' and old.status = 'active' and old.user_id is distinct from auth.uid()));
  -- Une notification sur un groupe devenu invisible ne mène plus nulle part.
  if tg_op = 'DELETE' then
    delete from public.notifications n
    where n.user_id = old.user_id and (
      exists (select 1 from public.groups g where g.id = n.group_id and g.id = old.group_id and g.is_private)
      or exists (select 1 from public.events e where e.id = n.event_id and e.group_id = old.group_id and e.is_private));
  end if;
  return null;
end $$;
create trigger cancel_invites after delete on public.group_members
  for each row execute function private.cancel_invites();
create trigger cancel_invites_role after update of role on public.group_members
  for each row when (old.role = 'organizer' and new.role <> 'organizer') execute function private.cancel_invites();

create function public.revoke_invites(target_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_organizer(target_group);
  delete from public.group_invites where group_id = target_group;
end $$;

revoke execute on function private.cancel_invites() from public, anon;
revoke execute on function public.revoke_invites(uuid) from public, anon;
grant execute on function public.revoke_invites(uuid) to authenticated;
