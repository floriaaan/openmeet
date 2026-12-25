import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { env } from "@/lib/server/env";
import { withinLimit } from "@/lib/server/rate-limit";
import { getViewer } from "@/lib/server/viewer";

const answer = z.array(z.object({ display_name: z.string(), lat: z.coerce.number(), lon: z.coerce.number() }));
export type Place = { label: string; lat: number; lon: number };

/** Recherche d'adresse par notre serveur : OpenStreetMap ne voit ni l'adresse IP ni l'identité des personnes. */
export async function GET(request: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "sign-in" }, { status: 401 });
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200) ?? "";
  if (query.length < 2) return NextResponse.json([]);
  const allowed =
    (await withinLimit("places", viewer.id, 30, 60)) && (await withinLimit("places", "everyone", 60, 60));
  if (!allowed) return NextResponse.json({ error: "limit" }, { status: 429 });

  const url = new URL("/search", env().NOMINATIM_URL);
  url.search = new URLSearchParams({ q: query, format: "jsonv2", limit: "5" }).toString();
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "OpenMeet (https://github.com/floriaaan/openmeet)",
        "accept-language": request.nextUrl.searchParams.get("lang") === "fr" ? "fr" : "en",
      },
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 86_400 },
    });
    const places = answer.parse(await response.json());
    return NextResponse.json(places.map(({ display_name, lat, lon }): Place => ({ label: display_name.slice(0, 200), lat, lon })));
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}
