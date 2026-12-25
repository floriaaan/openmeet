/** Au démarrage du serveur : connexion OpenID Connect décrite dans .env, puis suivi de la recherche. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ syncOidcProvider }, { keepSearchInSync }] = await Promise.all([
    import("./lib/server/oidc"),
    import("./lib/server/search"),
  ]);
  void keepSearchInSync();
  await syncOidcProvider();
}
