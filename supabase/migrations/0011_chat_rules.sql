-- Écrire demande de partager encore un groupe avec au moins une personne de la discussion.
create function private.can_write_in(target_conversation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_conversation_member(target_conversation) and exists (
    select 1 from public.conversation_members m
    where m.conversation_id = target_conversation and m.user_id <> (select auth.uid())
      and private.shares_group((select auth.uid()), m.user_id));
$$;
drop policy "écrire" on public.messages;
create policy "écrire" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.can_write_in(conversation_id));

-- Une discussion que tout le monde a quittée est effacée avec ses messages.
create function private.drop_empty_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conversations c where c.id = old.conversation_id
    and not exists (select 1 from public.conversation_members m where m.conversation_id = c.id);
  return null;
end $$;
create trigger drop_empty_conversation after delete on public.conversation_members
  for each row execute function private.drop_empty_conversation();

revoke execute on function private.can_write_in(uuid), private.drop_empty_conversation() from public, anon;
grant execute on function private.can_write_in(uuid) to authenticated;
