import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";
import { removeFiles } from "./files";
import { withinLimit } from "./rate-limit";
import { serviceClient, supabase } from "./supabase";

/** Le compte tel que le voit sa propriétaire : c'est le seul endroit qui lit une adresse e-mail. */
export async function myAccount() {
  const { data } = await (await supabase()).auth.getUser();
  if (!data.user) return null;
  const { id, email = "", identities } = data.user;
  return { id, email, hasPassword: identities?.some(({ provider }) => provider === "email") ?? false };
}

/** Redemande le mot de passe avant une action grave : un appareil laissé ouvert ne suffit pas. */
export async function passwordProblem(
  account: { id: string; email: string; hasPassword: boolean },
  password: string,
): Promise<"wrongPassword" | "tooMany" | null> {
  if (!account.hasPassword) return null;
  if (!password) return "wrongPassword";
  if (!(await withinLimit("password-check", account.id, 10, 15 * 60))) return "tooMany";
  const client = createClient(env().SUPABASE_INTERNAL_URL, env().SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email: account.email, password });
  if (!error) await client.auth.signOut({ scope: "local" });
  return error ? "wrongPassword" : null;
}

/** Vrai dans l'heure qui suit l'ouverture d'un lien reçu par e-mail : seul cas où l'ancien mot de passe n'est pas demandé. */
export async function cameFromEmail(): Promise<boolean> {
  const { data } = await (await supabase()).auth.getClaims();
  const since = Date.now() / 1000 - 3600;
  return (data?.claims.amr ?? []).some((entry) => typeof entry === "object" && entry.method === "otp" && entry.timestamp > since);
}

type Remove = () => PromiseLike<{ error: { code?: string; message: string } | null }>;

/** Efface un compte, puis ses fichiers et ceux des événements disparus avec lui. */
export async function deleteWithFiles(userId: string, remove: Remove) {
  const db = serviceClient();
  const [{ data: profile }, { data: owned }] = await Promise.all([
    db.from("profiles").select("avatar_path").eq("id", userId).maybeSingle(),
    db.from("groups").select("id").eq("owner_id", userId),
  ]);
  const groups = (owned ?? []).map(({ id }) => id);
  const { data: events } = await db
    .from("events")
    .select("id, picture_path, attachment_path")
    .or(`host_id.eq.${userId}${groups.length > 0 ? `,group_id.in.(${groups.join(",")})` : ""}`);
  const { error } = await remove();
  if (error) return error;
  const { data: left } = await db.from("events").select("id").in("id", (events ?? []).map(({ id }) => id));
  const kept = new Set(left?.map(({ id }) => id));
  await Promise.all([
    removeFiles("avatars", [profile?.avatar_path]),
    removeFiles("events", (events ?? []).filter(({ id }) => !kept.has(id)).flatMap((event) => [event.picture_path, event.attachment_path])),
  ]);
  return null;
}
