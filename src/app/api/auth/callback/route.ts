import { NextResponse, type NextRequest } from "next/server";
import { safePath } from "@/lib/safe-path";
import { env } from "@/lib/server/env";
import { listProviders } from "@/lib/server/providers";
import { supabase } from "@/lib/server/supabase";

/** Retour d'une connexion externe : le code reçu est échangé contre une session. */
export async function GET(request: NextRequest) {
  const { SITE_URL } = env();
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (code && (await listProviders()).length > 0) {
    const { error } = await (await supabase()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(SITE_URL + safePath(params.get("next")));
  }
  return NextResponse.redirect(`${SITE_URL}/auth?error=provider`);
}
