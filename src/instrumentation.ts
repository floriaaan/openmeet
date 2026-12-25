/** Au démarrage : enregistre la connexion OpenID Connect décrite dans .env (Keycloak, Authentik…). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.OIDC_ISSUER) return;
  const { syncOidcProvider } = await import("./lib/server/oidc");
  await syncOidcProvider();
}
