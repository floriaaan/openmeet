import { ok, service } from "../db/helpers";

export async function addEvents(groupSlug: string, count: number) {
  const group = await ok(service.from("groups").select("id, owner_id").eq("slug", groupSlug).single());
  const rows = Array.from({ length: count }, (_, n) => ({
    group_id: group.id, host_id: group.owner_id, name: `Sortie ${n + 1}`, starts_at: new Date(Date.now() + (n + 1) * 86_400_000).toISOString(),
  }));
  await ok(service.from("events").insert(rows).select("id"));
}

/** Ajoute d'un coup des messages dans la base jetable, comme s'ils étaient arrivés pendant une coupure. */
export async function addMessages(conversation: string, count: number) {
  const { created_by } = await ok(service.from("conversations").select("created_by").eq("id", conversation).single());
  const rows = Array.from({ length: count }, (_, n) => ({ conversation_id: conversation, sender_id: created_by, content: `manqué ${n + 1}` }));
  await ok(service.from("messages").insert(rows).select("id"));
}
