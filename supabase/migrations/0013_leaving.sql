-- Quitter une discussion efface aussi l'annonce de ses messages : elle ne mènerait plus nulle part.
create function private.forget_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications where user_id = old.user_id and conversation_id = old.conversation_id;
  return null;
end $$;
create trigger forget_conversation after delete on public.conversation_members
  for each row execute function private.forget_conversation();

-- Un événement qui devient privé garde seulement les inscrits du groupe : les autres ne pourraient plus ni le voir ni se retirer.
create function private.after_event_made_private() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.event_participants p where p.event_id = new.id and not exists (
    select 1 from public.group_members m where m.group_id = new.group_id and m.user_id = p.user_id and m.status = 'active');
  return null;
end $$;
create trigger after_event_made_private after update of is_private on public.events
  for each row when (new.is_private and not old.is_private) execute function private.after_event_made_private();

revoke execute on function private.forget_conversation(), private.after_event_made_private() from public, anon;
