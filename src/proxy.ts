import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { prefersFrench } from "./i18n/detect";
import { routing } from "./i18n/routing";

const handleLocale = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // Comme avant : seule l'arrivée sur l'accueil suit la langue du navigateur.
  if (
    request.nextUrl.pathname === "/" &&
    !request.headers.get("referer")?.startsWith(request.nextUrl.origin) &&
    prefersFrench(request.headers.get("accept-language"))
  ) {
    return NextResponse.redirect(new URL("/fr", request.url));
  }
  return handleLocale(request);
}

export const config = {
  // Tout sauf l'API, les fichiers internes de Next et les fichiers publics.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
