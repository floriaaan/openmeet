import "server-only";
import { env } from "./env";
import { OIDC_PROVIDER } from "./providers";
import { serviceClient } from "./supabase";

export async function syncOidcProvider() {
  const { OIDC_ISSUER, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, OIDC_NAME } = env();
  if (!OIDC_ISSUER || !OIDC_CLIENT_ID || !OIDC_CLIENT_SECRET) return;
  const provider = {
    name: OIDC_NAME,
    issuer: OIDC_ISSUER,
    client_id: OIDC_CLIENT_ID,
    client_secret: OIDC_CLIENT_SECRET,
    scopes: ["openid", "email", "profile"],
    enabled: true,
  };
  const { customProviders } = serviceClient().auth.admin;
  const existing = await customProviders.getProvider(OIDC_PROVIDER);
  const { error } = existing.data
    ? await customProviders.updateProvider(OIDC_PROVIDER, provider)
    : await customProviders.createProvider({ ...provider, identifier: OIDC_PROVIDER, provider_type: "oidc" });
  if (error) console.error("Connexion OpenID Connect non enregistrée :", error.message);
}
