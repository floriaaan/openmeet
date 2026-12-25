import "server-only";
import { z } from "zod";
import { supabase } from "./supabase";

export const PAGE_SIZE = 50;

const person = z.object({ id: z.string(), full_name: z.string(), avatar_path: z.string().nullable() });
export type Contact = z.infer<typeof person>;

export async function myConversations() {
  const { data, error } = await (await supabase()).rpc("my_conversations");
  if (error) throw error;
  return data.map(({ members, ...conversation }) => ({ ...conversation, members: z.array(person).parse(members) }));
}
export type Conversation = Awaited<ReturnType<typeof myConversations>>[number];

/** Messages du plus ancien au plus récent. « before » remonte le temps, « after » rattrape une coupure. */
export async function listMessages(conversationId: string, range: { before?: number; after?: number } = {}) {
  let query = (await supabase())
    .from("messages")
    .select("id, sender_id, content, created_at")
    .eq("conversation_id", conversationId);
  if (range.before) query = query.lt("id", range.before);
  if (range.after) query = query.gt("id", range.after);
  // Après une coupure, on reprend au premier message manqué : le navigateur redemande tant qu'il en reste.
  const forward = range.after !== undefined;
  const { data } = await query.order("id", { ascending: forward }).limit(PAGE_SIZE);
  return forward ? (data ?? []) : (data ?? []).reverse();
}
export type Message = Awaited<ReturnType<typeof listMessages>>[number];

export async function myNotifications() {
  const { data } = await (await supabase())
    .from("notifications")
    .select(
      `id, kind, created_at, read_at, conversation_id,
       actor:profiles!notifications_actor_id_fkey(id, full_name, avatar_path),
       group:groups(slug, name), event:events(slug, name)`,
    )
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
}
export type Notification = Awaited<ReturnType<typeof myNotifications>>[number];
