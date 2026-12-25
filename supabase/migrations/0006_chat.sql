-- Mes discussions en une seule requête : participants, dernier message, non lu.
create function public.my_conversations() returns table (
  id uuid, created_by uuid, last_message_at timestamptz, members jsonb, last_message text, last_sender_id uuid, is_unread boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.created_by, c.last_message_at,
    coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'full_name', p.full_name, 'avatar_path', p.avatar_path) order by p.full_name)
      from public.conversation_members m join public.profiles p on p.id = m.user_id
      where m.conversation_id = c.id and m.user_id <> me.user_id
    ), '[]'),
    last.content, last.sender_id,
    exists (select 1 from public.notifications n where n.user_id = me.user_id and n.conversation_id = c.id and n.read_at is null)
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  left join lateral (
    select left(content, 160) as content, sender_id from public.messages
    where conversation_id = c.id and created_at >= me.joined_at order by messages.id desc limit 1
  ) last on true
  where me.user_id = (select auth.uid())
  order by c.last_message_at desc limit 100;
$$;
revoke execute on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- Écrire à une seule personne rouvre la discussion déjà commencée avec elle.
create or replace function public.start_conversation(member_ids uuid[], first_message text) returns uuid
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
  if cardinality(others) = 1 then
    select m.conversation_id into conversation
    from public.conversation_members m
    where m.conversation_id in (select conversation_id from public.conversation_members where user_id = uid)
    group by m.conversation_id
    having count(*) = 2 and bool_or(m.user_id = others[1])
    limit 1;
  end if;
  if conversation is null then
    insert into public.conversations (created_by) values (uid) returning id into conversation;
    insert into public.conversation_members (conversation_id, user_id)
    select conversation, m from unnest(others || uid) m;
  end if;
  insert into public.messages (conversation_id, sender_id, content) values (conversation, uid, first_message);
  return conversation;
end $$;
