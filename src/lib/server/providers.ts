import "server-only";
import type { Provider } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";
import { env } from "./env";

const NAMES = { google: "Google", facebook: "Facebook", twitter: "X", azure: "Microsoft" } as const;
export const OIDC_PROVIDER = "custom:oidc";

const settings = z.object({ external: z.record(z.string(), z.boolean()), mailer_autoconfirm: z.boolean() });

const readSettings = cache(async () => {
  const answer = await fetch(`${env().SUPABASE_INTERNAL_URL}/auth/v1/settings`, {
    headers: { apikey: env().SUPABASE_ANON_KEY },
    next: { revalidate: 60 },
  })
    .then((response) => response.json())
    .catch(() => null);
  return settings.safeParse(answer).data;
});

export const addressesAreVerified = async () => (await readSettings())?.mailer_autoconfirm === false;

/**
 * Connexions externes activées. Aucune tant que les e-mails ne sont pas vérifiés : sinon quelqu'un pourrait
 * créer un compte avec l'adresse d'un autre, puis profiter de sa première connexion externe.
 */
export async function listProviders(): Promise<{ id: Provider; name: string }[]> {
  const data = await readSettings();
  if (!data || data.mailer_autoconfirm) return [];
  const { external } = data;
  const list: { id: Provider; name: string }[] = (Object.keys(NAMES) as (keyof typeof NAMES)[])
    .filter((id) => external[id])
    .map((id) => ({ id, name: NAMES[id] }));
  if (env().OIDC_ISSUER && env().OIDC_CLIENT_ID) list.push({ id: OIDC_PROVIDER, name: env().OIDC_NAME });
  return list;
}
