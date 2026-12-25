import "server-only";

/** Seuls les scripts du site s'exécutent : un texte piégé affiché par erreur resterait sans effet. */
export function contentSecurityPolicy(nonce: string): string {
  const https = process.env.SITE_URL?.startsWith("https:");
  const directives = {
    "default-src": "'self'",
    "script-src": `'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' data: blob: https://*.basemaps.cartocdn.com",
    "connect-src": "'self'",
    "worker-src": "'self'",
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
    ...(https && { "upgrade-insecure-requests": "" }),
  };
  return Object.entries(directives)
    .map(([name, value]) => `${name} ${value}`.trim())
    .join("; ");
}
