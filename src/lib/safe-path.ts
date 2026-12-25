/** N'accepte qu'une adresse de ce site : un lien piégé ne peut pas renvoyer ailleurs après la connexion. */
export function safePath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || /[\\\u0000-\u001f]/.test(value)) return fallback;
  const base = "http://openmeet.invalid";
  const url = URL.canParse(value, base) ? new URL(value, base) : null;
  return url?.origin === base && !url.pathname.startsWith("//") ? url.pathname + url.search : fallback;
}
