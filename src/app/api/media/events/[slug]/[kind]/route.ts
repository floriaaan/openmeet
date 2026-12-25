import { smaller } from "@/lib/server/files";
import { serviceClient, supabase } from "@/lib/server/supabase";

const MISSING = () => new Response(null, { status: 404 });

/** Image ou document d'un événement. La base décide d'abord si la personne peut voir l'événement. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; kind: string }> }) {
  const { slug, kind } = await params;
  if (kind !== "picture" && kind !== "document") return MISSING();
  const { data: event } = await (await supabase())
    .from("events")
    .select("picture_path, attachment_path, attachment_name")
    .eq("slug", slug)
    .maybeSingle();
  const path = kind === "picture" ? event?.picture_path : event?.attachment_path;
  if (!path) return MISSING();
  const { data: file } = await serviceClient().storage.from("events").download(path);
  if (!file) return MISSING();
  const small = kind === "picture" && new URL(request.url).searchParams.has("small");
  const body = small ? new Blob([new Uint8Array(await smaller(await file.arrayBuffer()))], { type: file.type }) : file;
  return new Response(body, {
    headers: {
      "content-type": file.type,
      "content-length": String(body.size),
      "cache-control": kind === "picture" ? "private, max-age=86400" : "private, no-store",
      "content-security-policy": "default-src 'none'; sandbox",
      ...(kind === "document" && {
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(event?.attachment_name ?? "document")}`,
      }),
    },
  });
}
