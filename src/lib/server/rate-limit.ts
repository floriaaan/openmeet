import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "./env";
import { serviceClient } from "./supabase";

/** L'adresse vient du proxy interne, qui écrase toute valeur envoyée par le visiteur. */
export const visitorIp = async () => (await headers()).get("x-client-ip") ?? "local";

/** Vrai tant que la limite n'est pas atteinte. La clé est masquée : ni adresse IP ni e-mail en clair dans la base. */
export async function withinLimit(action: string, subject: string, max: number, seconds: number): Promise<boolean> {
  const hash = createHmac("sha256", env().APP_SECRET).update(subject.toLowerCase()).digest("hex").slice(0, 32);
  const { data, error } = await serviceClient().rpc("hit_rate_limit", {
    limit_key: `${action}:${hash}`,
    max_hits: max,
    per_seconds: seconds,
  });
  if (error) console.error("Limite indisponible :", error.message);
  return data === true;
}
