import "server-only";
import { cache } from "react";
import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";
import { supabase } from "./supabase";

const stats = z.object({
  users: z.number(),
  users_last_30_days: z.number(),
  groups: z.number(),
  private_groups: z.number(),
  upcoming_events: z.number(),
  participations: z.number(),
  open_reports: z.number(),
  newsletter: z.number(),
  signups_by_week: z.array(z.object({ week: z.string(), count: z.number() })),
  categories: z.array(z.object({ id: z.enum(CATEGORIES), groups: z.number(), events: z.number() })),
});

export const adminStats = cache(async () => {
  const { data, error } = await (await supabase()).rpc("admin_stats");
  if (error) throw error;
  return stats.parse(data);
});

export async function adminReports() {
  return (await (await supabase()).rpc("admin_reports")).data ?? [];
}

export async function adminLog() {
  const db = await supabase();
  const { data } = await db.from("audit_log").select("id, actor_id, action, target_table, created_at").order("id", { ascending: false }).limit(50);
  const ids = [...new Set((data ?? []).map(({ actor_id }) => actor_id).filter((id) => id !== null))];
  const { data: people } = await db.from("profiles").select("id, full_name").in("id", ids);
  const names = new Map(people?.map(({ id, full_name }) => [id, full_name]));
  return (data ?? []).map((row) => ({ ...row, actor: names.get(row.actor_id ?? "") ?? null }));
}

export async function listAdmins() {
  const { data } = await (await supabase()).from("app_admins").select("person:profiles(id, full_name, avatar_path)").order("created_at");
  return (data ?? []).map(({ person }) => person);
}
