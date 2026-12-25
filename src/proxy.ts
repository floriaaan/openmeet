import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { prefersFrench } from "./i18n/detect";
import { routing } from "./i18n/routing";
import { contentSecurityPolicy } from "./lib/server/csp";
import { env } from "./lib/server/env";
import { createSessionClient } from "./lib/server/supabase";

const handleLocale = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  // Comme avant : seule l'arrivée sur l'accueil suit la langue du navigateur.
  if (
    request.nextUrl.pathname === "/" &&
    !fromThisSite(request) &&
    prefersFrench(request.headers.get("accept-language"))
  ) {
    return NextResponse.redirect(new URL("/fr", request.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy(nonce);
  request.headers.set("content-security-policy", policy);
  request.headers.set("x-path", request.nextUrl.pathname + request.nextUrl.search);
  const refreshed = await refreshSession(request);

  const response = handleLocale(request);
  response.headers.set("content-security-policy", policy);
  for (const { name, value, options } of refreshed) response.cookies.set(name, value, options);
  return response;
}

/** L'adresse publique vient des réglages : derrière un proxy, le serveur ne la voit pas dans la requête. */
function fromThisSite(request: NextRequest): boolean {
  const referer = request.headers.get("referer") ?? "";
  return URL.canParse(referer) && new URL(referer).origin === new URL(env().SITE_URL).origin;
}

type Cookies = Parameters<NonNullable<Parameters<typeof createSessionClient>[0]["setAll"]>>[0];

/** Renouvelle une session expirée avant d'afficher la page. Aucun appel si elle est encore valable. */
async function refreshSession(request: NextRequest): Promise<Cookies> {
  if (!request.cookies.getAll().some(({ name }) => name.startsWith("openmeet-session"))) return [];
  let changed: Cookies = [];
  const client = createSessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (list) => {
      changed = list;
      for (const { name, value } of list) request.cookies.set(name, value);
    },
  });
  await client.auth.getSession();
  return changed;
}

export const config = {
  // Tout sauf l'API, les fichiers internes de Next et les fichiers publics.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
