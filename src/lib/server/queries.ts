import "server-only";
import { cache } from "react";
import type { Category } from "@/lib/categories";
import { env } from "./env";
import { supabase } from "./supabase";

const PERSON = "id, full_name, avatar_path";
const EVENT_CARD =
  "id, slug, name, starts_at, time_zone, category_id, location_label, participant_count, is_private, picture_path, group:groups(slug, name)";
const GROUP_CARD = "id, slug, name, description, category_id, location_label, member_count, is_private";

export type Near = { lat: number; lon: number };
const NEAR_RADIUS_KM = 50;

type Filters = { category?: Category; near?: Near; page?: number; size?: number };

/** Une ligne de plus que demandé indique s'il existe une page suivante, sans compter toute la table. */
function paginate<T>(rows: T[] | null, size: number) {
  return { items: (rows ?? []).slice(0, size), hasMore: (rows?.length ?? 0) > size };
}

export async function listGroups({ category, near, page = 1, size = 24 }: Filters) {
  const db = await supabase();
  let query = near
    ? db.rpc("groups_nearby", { ...near, radius_km: NEAR_RADIUS_KM }).select(GROUP_CARD)
    : db.from("groups").select(GROUP_CARD);
  if (category) query = query.eq("category_id", category);
  const { data, error } = await query
    .order("member_count", { ascending: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * size, page * size);
  if (error) throw error;
  return paginate(data, size);
}
export type GroupCard = Awaited<ReturnType<typeof listGroups>>["items"][number];

export async function listEvents({
  category, near, from, to, groupId, past = false, page = 1, size = 24,
}: Filters & { from?: Date; to?: Date; groupId?: string; past?: boolean }) {
  const db = await supabase();
  let query = near
    ? db.rpc("events_nearby", { ...near, radius_km: NEAR_RADIUS_KM }).select(EVENT_CARD)
    : db.from("events").select(EVENT_CARD);
  if (category) query = query.eq("category_id", category);
  if (groupId) query = query.eq("group_id", groupId);
  if (from) query = query.gte("starts_at", from.toISOString());
  if (to) query = query.lt("starts_at", to.toISOString());
  const { data, error } = await query.order("starts_at", { ascending: !past }).range((page - 1) * size, page * size);
  if (error) throw error;
  return paginate(data, size);
}
export type EventCard = Awaited<ReturnType<typeof listEvents>>["items"][number];

/** Débuts d'événements d'une période : sert à marquer les jours occupés dans la semaine. */
export async function eventStarts(from: Date, to: Date) {
  const { data } = await (await supabase())
    .from("events")
    .select("starts_at, time_zone")
    .gte("starts_at", from.toISOString())
    .lt("starts_at", to.toISOString())
    .limit(1000);
  return data ?? [];
}

export const getGroup = cache(async (slug: string) => {
  const { data } = await (await supabase())
    .from("groups")
    .select(`${GROUP_CARD}, tags, latitude, longitude, owner_id, created_at, owner:profiles!groups_owner_id_fkey(${PERSON})`)
    .eq("slug", slug)
    .maybeSingle();
  return data;
});
export type Group = NonNullable<Awaited<ReturnType<typeof getGroup>>>;

/** Nom d'un groupe privé dont on a l'adresse, et état de sa propre demande. */
export const getTeaser = cache(async (slug: string) => {
  const { data } = await (await supabase()).rpc("group_teaser", { group_slug: slug });
  return data?.[0] ?? null;
});

/** Ma place dans un groupe et mon favori. */
export async function myPlaceIn(groupId: string, userId: string) {
  const db = await supabase();
  const [membership, favorite] = await Promise.all([
    db.from("group_members").select("role, status").eq("group_id", groupId).eq("user_id", userId).maybeSingle(),
    db.from("favorite_groups").select("group_id").eq("group_id", groupId).maybeSingle(),
  ]);
  const active = membership.data?.status === "active";
  return {
    isMember: active,
    isPending: membership.data?.status === "pending",
    isOrganizer: active && membership.data?.role === "organizer",
    isFavorite: favorite.data !== null,
  };
}

export async function listMembers(groupId: string, { status = "active", page = 1, size = 48 } = {}) {
  const { data } = await (await supabase())
    .from("group_members")
    .select(`role, person:profiles(${PERSON})`)
    .eq("group_id", groupId)
    .eq("status", status)
    .order("role", { ascending: false })
    .order("created_at")
    .range((page - 1) * size, page * size);
  return paginate(data, size);
}

/** Groupes de la personne connectée, demandes en attente comprises. */
export async function myGroups(userId: string) {
  const { data } = await (await supabase())
    .from("group_members")
    .select(`role, status, group:groups(${GROUP_CARD}, owner_id)`)
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(200);
  return (data ?? []).filter((row) => row.group !== null);
}

export const getEvent = cache(async (slug: string) => {
  const { data } = await (await supabase())
    .from("events")
    .select(
      `${EVENT_CARD}, description, ends_at, latitude, longitude, external_url, attachment_path, attachment_name, host_id, group_id,
       host:profiles!events_host_id_fkey(${PERSON})`,
    )
    .eq("slug", slug)
    .maybeSingle();
  return data;
});
export type Event = NonNullable<Awaited<ReturnType<typeof getEvent>>>;

export const myPlaceAt = cache(async (eventId: string, groupId: string, userId: string) => {
  const db = await supabase();
  const [participation, favorite, organizer] = await Promise.all([
    db.from("event_participants").select("event_id").eq("event_id", eventId).eq("user_id", userId).maybeSingle(),
    db.from("favorite_events").select("event_id").eq("event_id", eventId).maybeSingle(),
    db.from("group_members").select("role").eq("group_id", groupId).eq("user_id", userId).eq("role", "organizer").maybeSingle(),
  ]);
  return {
    isGoing: participation.data !== null,
    isFavorite: favorite.data !== null,
    isOrganizer: organizer.data !== null,
  };
});

export async function listParticipants(eventId: string, size = 48) {
  const { data } = await (await supabase())
    .from("event_participants")
    .select(`person:profiles(${PERSON})`)
    .eq("event_id", eventId)
    .order("created_at")
    .limit(size);
  return (data ?? []).map(({ person }) => person);
}

export const siteTimeZone = () => env().TIME_ZONE;

/** Relit des fiches trouvées par la recherche, dans le même ordre. Ce qui n'est pas visible disparaît. */
function inOrder<T extends { id: string }>(ids: string[], rows: T[] | null): T[] {
  const byId = new Map(rows?.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id)).filter((row) => row !== undefined);
}

export async function getGroupsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return inOrder(ids, (await (await supabase()).from("groups").select(GROUP_CARD).in("id", ids)).data);
}

export async function getEventsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return inOrder(ids, (await (await supabase()).from("events").select(EVENT_CARD).in("id", ids)).data);
}

export const getProfile = cache(async (id: string) => {
  const { data } = await (await supabase()).from("profiles").select(`${PERSON}, bio, created_at`).eq("id", id).maybeSingle();
  return data;
});

/** Agenda personnel : participations à venir, puis favoris. */
export async function myAgenda(userId: string) {
  const db = await supabase();
  const [going, events, groups] = await Promise.all([
    db.from("event_participants").select(`event:events!inner(${EVENT_CARD})`).eq("user_id", userId)
      .gte("event.starts_at", new Date().toISOString()).limit(200),
    db.from("favorite_events").select(`event:events!inner(${EVENT_CARD})`).order("created_at", { ascending: false }).limit(50),
    db.from("favorite_groups").select(`group:groups!inner(${GROUP_CARD})`).order("created_at", { ascending: false }).limit(50),
  ]);
  return {
    going: (going.data ?? []).map(({ event }) => event).sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
    events: (events.data ?? []).map(({ event }) => event),
    groups: (groups.data ?? []).map(({ group }) => group),
  };
}
