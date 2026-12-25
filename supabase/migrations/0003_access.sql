-- OpenMeet : droits d'accès. Refus par défaut, chaque ouverture est écrite ici.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public, private from public, anon, authenticated;

grant usage on schema private to anon, authenticated;
grant execute on function
  private.is_admin(), private.is_active_member(uuid), private.is_organizer(uuid), private.has_admin_access(uuid),
  private.can_read_group(uuid), private.can_read_event(uuid), private.is_conversation_member(uuid),
  private.can_read_message(uuid, timestamptz),
  private.distance_km(double precision, double precision, double precision, double precision)
to anon, authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- Lisible par tous
grant select on public.categories, public.profiles to anon, authenticated;
create policy "lecture publique" on public.categories for select using (true);
create policy "lecture publique" on public.profiles for select using (true);
grant update (full_name, bio) on public.profiles to authenticated;
create policy "modifier son profil" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Strictement personnel
grant select, update (phone) on public.profile_private to authenticated;
create policy "lire le sien" on public.profile_private for select to authenticated using (user_id = (select auth.uid()));
create policy "modifier le sien" on public.profile_private for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.app_admins to authenticated;
create policy "lecture par les admins" on public.app_admins for select to authenticated using ((select private.is_admin()));

-- Groupes
grant select on public.groups to anon, authenticated;
grant insert (name, description, category_id, tags, location_label, latitude, longitude, is_private) on public.groups to authenticated;
grant update (name, description, category_id, tags, location_label, latitude, longitude, is_private) on public.groups to authenticated;
grant delete on public.groups to authenticated;
create policy "lire" on public.groups for select using (
  not is_private or owner_id = (select auth.uid()) or private.is_active_member(id) or private.has_admin_access(id));
create policy "créer" on public.groups for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "modifier" on public.groups for update to authenticated
  using (private.is_organizer(id) or (select private.is_admin()))
  with check (private.is_organizer(id) or (select private.is_admin()));
create policy "supprimer" on public.groups for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

-- Membres : liste réservée aux personnes connectées, écriture par les fonctions seulement
grant select on public.group_members to authenticated;
create policy "lire" on public.group_members for select to authenticated using (
  user_id = (select auth.uid())
  or (status = 'active' and private.can_read_group(group_id))
  or private.is_organizer(group_id));

-- Événements
grant select on public.events to anon, authenticated;
grant insert (group_id, name, description, category_id, starts_at, ends_at, time_zone, location_label, latitude, longitude, external_url, is_private) on public.events to authenticated;
grant update (name, description, category_id, starts_at, ends_at, time_zone, location_label, latitude, longitude, external_url, is_private) on public.events to authenticated;
grant delete on public.events to authenticated;
create policy "lire" on public.events for select using (
  not is_private or private.is_active_member(group_id) or private.has_admin_access(group_id));
create policy "créer" on public.events for insert to authenticated
  with check (host_id = (select auth.uid()) and private.is_organizer(group_id));
create policy "modifier" on public.events for update to authenticated
  using (private.is_organizer(group_id) or (select private.is_admin()))
  with check (private.is_organizer(group_id) or (select private.is_admin()));
create policy "supprimer" on public.events for delete to authenticated
  using (private.is_organizer(group_id) or (select private.is_admin()));

grant select, insert (event_id), delete on public.event_participants to authenticated;
create policy "lire" on public.event_participants for select to authenticated using (private.can_read_event(event_id));
create policy "participer" on public.event_participants for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_read_event(event_id));
create policy "se retirer" on public.event_participants for delete to authenticated using (user_id = (select auth.uid()));

-- Favoris
grant select, insert (group_id), delete on public.favorite_groups to authenticated;
create policy "lire les siens" on public.favorite_groups for select to authenticated using (user_id = (select auth.uid()));
create policy "ajouter" on public.favorite_groups for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_read_group(group_id));
create policy "retirer" on public.favorite_groups for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert (event_id), delete on public.favorite_events to authenticated;
create policy "lire les siens" on public.favorite_events for select to authenticated using (user_id = (select auth.uid()));
create policy "ajouter" on public.favorite_events for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_read_event(event_id));
create policy "retirer" on public.favorite_events for delete to authenticated using (user_id = (select auth.uid()));

-- Discussion : participants seulement, admins compris
grant select on public.conversations, public.conversation_members to authenticated;
create policy "lire" on public.conversations for select to authenticated using (private.is_conversation_member(id));
create policy "lire" on public.conversation_members for select to authenticated using (private.is_conversation_member(conversation_id));
grant select, insert (conversation_id, content), delete on public.messages to authenticated;
create policy "lire" on public.messages for select to authenticated using (private.can_read_message(conversation_id, created_at));
create policy "écrire" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id));
create policy "effacer les siens" on public.messages for delete to authenticated using (sender_id = (select auth.uid()));

-- Notifications : créées par la base, jamais par un utilisateur
grant select, update (read_at), delete on public.notifications to authenticated;
create policy "lire les siennes" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "marquer lue" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "effacer" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- Signalements
grant insert (group_id, event_id, reported_user_id, message_id, reason, details), select on public.reports to authenticated;
create policy "signaler" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "lecture par les admins" on public.reports for select to authenticated using ((select private.is_admin()));

-- Annonces du site
grant select on public.alerts to anon, authenticated;
grant insert (title, body, level, is_active), update (title, body, level, is_active), delete on public.alerts to authenticated;
create policy "lire" on public.alerts for select using (is_active or (select private.is_admin()));
create policy "gérer" on public.alerts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select on public.audit_log to authenticated;
create policy "lecture par les admins" on public.audit_log for select to authenticated using ((select private.is_admin()));

-- newsletter_subscriptions et group_invites : aucune règle, donc aucun accès par l'API.

grant execute on function public.group_teaser(text),
  public.groups_nearby(double precision, double precision, double precision),
  public.events_nearby(double precision, double precision, double precision) to anon, authenticated;
grant execute on function
  public.my_account_state(), public.delete_my_account(),
  public.join_group(text), public.leave_group(uuid), public.accept_member(uuid, uuid), public.remove_member(uuid, uuid),
  public.set_member_role(uuid, uuid, text), public.create_invite(uuid), public.accept_invite(text),
  public.start_conversation(uuid[], text), public.add_conversation_member(uuid, uuid), public.leave_conversation(uuid),
  public.search_contacts(text), public.admin_open_group(uuid), public.admin_resolve_report(bigint), public.admin_stats()
to authenticated;

-- Temps réel : les règles ci-dessus s'appliquent à chaque abonné.
do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
alter publication supabase_realtime add table public.messages, public.notifications;

-- Fichiers : écrits par le serveur du site après contrôle, jamais directement par un utilisateur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 1048576, array['image/webp']),
  ('events', 'events', false, 5242880, null)
on conflict (id) do nothing;
