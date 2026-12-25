import { ok, service } from "../db/helpers";

/** Ajoute d'un coup des messages dans la base jetable, comme s'ils étaient arrivés pendant une coupure. */
export async function addMessages(conversation: string, count: number) {
  const { created_by } = await ok(service.from("conversations").select("created_by").eq("id", conversation).single());
  const rows = Array.from({ length: count }, (_, n) => ({ conversation_id: conversation, sender_id: created_by, content: `manqué ${n + 1}` }));
  await ok(service.from("messages").insert(rows).select("id"));
}
