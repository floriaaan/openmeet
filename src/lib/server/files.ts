import "server-only";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { serviceClient } from "./supabase";

const MAX_PICTURE = 5 * 1024 * 1024;
const MAX_ATTACHMENT = 4 * 1024 * 1024;

export const sentFile = (value: FormDataEntryValue | null): File | null =>
  value instanceof File && value.size > 0 ? value : null;

/** Réencode l'image : la taille est réduite, et les données cachées (position GPS, code) disparaissent. */
export async function toWebp(file: File, width: number, height: number): Promise<Buffer | null> {
  if (file.size > MAX_PICTURE) return null;
  try {
    const image = sharp(await file.arrayBuffer(), { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format)) return null;
    return await image.rotate().resize(width, height, { fit: "cover" }).webp({ quality: 74 }).toBuffer();
  } catch {
    return null;
  }
}

export const smaller = (picture: ArrayBuffer) => sharp(picture).resize(640).webp({ quality: 74 }).toBuffer();

const SIGNATURES: [type: string, start: string][] = [
  ["application/pdf", "%PDF-"],
  ["image/png", "\x89PNG\r\n"],
  ["image/jpeg", "\xff\xd8\xff"],
];

/** Le type est lu dans le contenu : le nom et le type annoncés par le navigateur peuvent mentir. */
export async function readAttachment(file: File): Promise<{ body: Buffer; type: string } | null> {
  if (file.size > MAX_ATTACHMENT) return null;
  const body = Buffer.from(await file.arrayBuffer());
  const start = body.subarray(0, 8).toString("latin1");
  const type = SIGNATURES.find(([, signature]) => start.startsWith(signature))?.[0];
  return type ? { body, type } : null;
}

export async function store(bucket: "avatars" | "events", folder: string, kind: string, body: Buffer, contentType: string) {
  const extension = contentType === "image/webp" ? ".webp" : "";
  const path = `${folder}/${kind}-${randomBytes(8).toString("hex")}${extension}`;
  const { error } = await serviceClient().storage.from(bucket).upload(path, body, { contentType, cacheControl: "31536000" });
  if (error) throw error;
  return path;
}

export async function removeFiles(bucket: "avatars" | "events", paths: (string | null | undefined)[]) {
  const list = paths.filter((path): path is string => Boolean(path));
  if (list.length === 0) return;
  const { error } = await serviceClient().storage.from(bucket).remove(list);
  if (error) console.error("Fichiers non effacés :", error.message);
}

/** À appeler avant d'effacer des événements : la base ne supprime pas les fichiers avec eux. */
export async function eventFiles(filter: { column: "id" | "group_id" | "host_id"; value: string }): Promise<string[]> {
  const { data } = await serviceClient().from("events").select("picture_path, attachment_path").eq(filter.column, filter.value);
  return (data ?? []).flatMap((row) => [row.picture_path, row.attachment_path]).filter((path) => path !== null);
}
