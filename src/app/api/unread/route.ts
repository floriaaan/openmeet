import { NextResponse } from "next/server";
import { getViewer } from "@/lib/server/viewer";

export const GET = async () =>
  NextResponse.json((await getViewer())?.unread ?? 0, { headers: { "cache-control": "no-store" } });
