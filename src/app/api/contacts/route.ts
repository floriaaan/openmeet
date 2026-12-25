import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/server/supabase";

/** Personnes d'un groupe commun dont le nom contient le texte. Un visiteur n'obtient rien. */
export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.get("q")?.slice(0, 80) ?? "";
  const { data, error } = await (await supabase()).rpc("search_contacts", { search });
  return error ? NextResponse.json([], { status: 403 }) : NextResponse.json(data);
}
