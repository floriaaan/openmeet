import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "@/lib/safe-path";
import { env } from "@/lib/server/env";
import { listProviders } from "@/lib/server/providers";
import { supabase } from "@/lib/server/supabase";

/** Départ vers Google, Facebook, X, Microsoft ou le fournisseur OpenID Connect. */
export async function GET(request: NextRequest) {
  const { SITE_URL, SUPABASE_INTERNAL_URL } = env();
  const params = request.nextUrl.searchParams;
  const provider = (await listProviders()).find(({ id }) => id === params.get("provider"));
  if (!provider) return NextResponse.redirect(`${SITE_URL}/auth?error=provider`);
  const callback = new URL("/api/auth/callback", SITE_URL);
  callback.searchParams.set("next", safePath(params.get("next")));
  const { data } = await (await supabase()).auth.signInWithOAuth({
    provider: provider.id,
    options: { redirectTo: callback.href, skipBrowserRedirect: true, scopes: provider.id === "azure" ? "email" : undefined },
  });
  if (!data.url) return NextResponse.redirect(`${SITE_URL}/auth?error=provider`);
  // Le serveur parle à l'adresse interne ; le navigateur, lui, passe par l'adresse publique.
  return NextResponse.redirect(data.url.replace(SUPABASE_INTERNAL_URL, SITE_URL));
}
