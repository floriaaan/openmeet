import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { listMessages } from "@/lib/server/chat";

const range = z.object({ before: z.coerce.number().int().positive().optional(), after: z.coerce.number().int().positive().optional() });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const query = range.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const id = z.uuid().safeParse((await params).id);
  if (!query.success || !id.success) return NextResponse.json([], { status: 400 });
  return NextResponse.json(await listMessages(id.data, query.data), { headers: { "cache-control": "no-store" } });
}
