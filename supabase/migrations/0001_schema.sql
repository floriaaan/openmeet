-- OpenMeet : tables. Rien n'est accessible par défaut, les droits sont dans 0003_access.sql.

create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- Les objets créés ensuite ne sont ouverts à personne tant qu'un droit explicite n'est pas donné.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;
alter default privileges revoke execute on functions from public;

create table public.categories (
  id text primary key check (id ~ '^[a-z]+$'),
  position smallint not null unique
);
insert into public.categories (id, position)
select id, ordinality
from unnest(array['tech','sport','culture','music','games','food','nature','languages','business','wellbeing','family','volunteering','other'])
  with ordinality as c(id, ordinality);

-- Profil public. L'e-mail reste dans auth.users, le téléphone dans profile_private.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_path text check (char_length(avatar_path) <= 200),
  created_at timestamptz not null default now()
);

create table public.profile_private (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (phone ~ '^\+?[0-9 ().-]{6,25}$')
);

create table public.app_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 5000),
  category_id text not null default 'other' references public.categories (id),
  tags text[] not null default '{}' check (cardinality(tags) <= 10 and char_length(array_to_string(tags, '')) <= 300),
  location_label text check (char_length(location_label) between 1 and 200),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  is_private boolean not null default false,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  member_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null))
);
create index groups_public_recent on public.groups (created_at desc) where not is_private;
create index groups_owner on public.groups (owner_id);
create index groups_category on public.groups (category_id);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'organizer')),
  status text not null default 'active' check (status in ('active', 'pending')),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user on public.group_members (user_id, status);

create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  token_hash bytea not null unique,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index group_invites_group on public.group_invites (group_id);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  group_id uuid not null references public.groups (id) on delete cascade,
  host_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 10000),
  category_id text not null default 'other' references public.categories (id),
  starts_at timestamptz not null,
  ends_at timestamptz check (ends_at > starts_at),
  time_zone text not null default 'UTC',
  location_label text check (char_length(location_label) between 1 and 200),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  external_url text check (external_url ~ '^https://[^\s]+$' and char_length(external_url) <= 500),
  picture_path text,
  attachment_path text,
  attachment_name text check (char_length(attachment_name) <= 120),
  is_private boolean not null default false,
  participant_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null))
);
create index events_public_upcoming on public.events (starts_at) where not is_private;
create index events_group on public.events (group_id, starts_at);
create index events_host on public.events (host_id);

create table public.event_participants (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_participants_user on public.event_participants (user_id);

create table public.favorite_groups (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
create index favorite_groups_group on public.favorite_groups (group_id);

create table public.favorite_events (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create index favorite_events_event on public.favorite_events (event_id);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user on public.conversation_members (user_id);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid default auth.uid() references public.profiles (id) on delete set null,
  content text not null check (char_length(btrim(content)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index messages_conversation on public.messages (conversation_id, id desc);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('event_participation', 'message', 'group_request', 'group_accepted')),
  actor_id uuid references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on public.notifications (user_id, created_at desc);
create unique index notifications_one_unread_per_conversation
  on public.notifications (user_id, conversation_id) where kind = 'message' and read_at is null;

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  group_id uuid references public.groups (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete cascade,
  message_id bigint references public.messages (id) on delete set null,
  message_excerpt text,
  reason text not null check (reason in ('spam', 'harassment', 'inappropriate', 'fraud', 'other')),
  details text not null default '' check (char_length(details) <= 2000),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create index reports_open on public.reports (created_at desc) where resolved_at is null;

create table public.alerts (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 500),
  level text not null default 'info' check (level in ('info', 'warning')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Aucun accès par l'API : seul le serveur du site lit et écrit cette table.
create table public.newsletter_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 254),
  name text check (char_length(name) <= 80),
  locale text not null default 'en' check (locale in ('en', 'fr')),
  token_hash bytea,
  token_expires_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target_table text not null,
  target_id text not null,
  created_at timestamptz not null default now()
);

-- Un admin ouvre un groupe privé pour une heure, et cette ouverture est tracée.
create table private.admin_access (
  admin_id uuid not null references public.app_admins (user_id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  expires_at timestamptz not null,
  primary key (admin_id, group_id)
);

create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);
