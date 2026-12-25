import "server-only";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { withinLimit } from "./rate-limit";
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

/** La version pour téléphone est rangée à côté de l'image : « x.webp » et « x-640.webp ». */
export const smallPath = (path: string) => path.replace(/\.webp$/, "-640.webp");

/** Lire une image coûte du calcul : pas plus de 60 par heure et par compte. */
export const mayUpload = (userId: string) => withinLimit("pictures", userId, 60, 60 * 60);

export async function storePicture(eventId: string, picture: Buffer) {
  const path = await store("events", eventId, "picture", picture, "image/webp");
  const small = await sharp(picture).resize(640).webp({ quality: 74 }).toBuffer();
  const { error } = await serviceClient().storage.from("events").upload(smallPath(path), small, { contentType: "image/webp" });
  if (error) throw error;
  return path;
}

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
  const list = paths
    .filter((path): path is string => Boolean(path))
    .flatMap((path) => (bucket === "events" && path.endsWith(".webp") ? [path, smallPath(path)] : [path]));
  if (list.length === 0) return;
  const { error } = await serviceClient().storage.from(bucket).remove(list);
  if (error) console.error("Fichiers non effacés :", error.message);
}

/** À appeler avant d'effacer des événements : la base ne supprime pas les fichiers avec eux. */
export async function eventFiles(filter: { column: "id" | "group_id" | "host_id"; value: string }): Promise<string[]> {
  const { data } = await serviceClient().from("events").select("picture_path, attachment_path").eq(filter.column, filter.value);
  return (data ?? []).flatMap((row) => [row.picture_path, row.attachment_path]).filter((path) => path !== null);
}
