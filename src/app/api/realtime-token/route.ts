import { NextResponse } from "next/server";
import { env } from "@/lib/server/env";
import { supabase } from "@/lib/server/supabase";

/**
 * Jeton court pour recevoir les messages en direct. L'adresse publique n'ouvre ni la base ni les comptes :
 * il ne sert qu'à écouter ce que la personne a déjà le droit de lire.
 */
export async function GET() {
  const { data } = await (await supabase()).auth.getSession();
  if (!data.session) return NextResponse.json(null, { status: 401 });
  return NextResponse.json(
    { key: env().SUPABASE_ANON_KEY, token: data.session.access_token, expiresAt: data.session.expires_at },
    { headers: { "cache-control": "no-store" } },
  );
}
