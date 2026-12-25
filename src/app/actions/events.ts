"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { eventSchema } from "@/lib/schemas";
import { finish } from "@/lib/server/action";
import { explain } from "@/lib/server/errors";
import { eventFiles, mayUpload, readAttachment, removeFiles, sentFile, store, storePicture, toWebp } from "@/lib/server/files";
import { myPlaceIn } from "@/lib/server/queries";
import { serviceClient, supabase } from "@/lib/server/supabase";
import { getViewer } from "@/lib/server/viewer";

type Files = {
  picture: Buffer | null;
  attachment: { body: Buffer; type: string; name: string } | null;
};

/**
 * Contrôle les fichiers avant toute écriture, pour ne pas créer un événement à moitié.
 * Les droits passent d'abord : un inconnu ne doit pas pouvoir faire travailler le serveur sur ses images.
 */
async function readFiles(groupId: string, form: FormData): Promise<{ files?: Files; state?: FormState }> {
  const [picture, attachment] = [sentFile(form.get("picture")), sentFile(form.get("attachment"))];
  if (!picture && !attachment) return { files: { picture: null, attachment: null } };
  const viewer = await getViewer();
  const refuse = async (code: string) => ({ state: { error: await explain({ code, message: "" }), values: keepValues(form) } });
  if (!viewer) return refuse("PT401");
  if (!viewer.isAdmin && !(await myPlaceIn(groupId, viewer.id)).isOrganizer) return refuse("PT403");
  if (!(await mayUpload(viewer.id))) return refuse("PT429");
  const [webp, document] = await Promise.all([
    picture && toWebp(picture, 1200, 600),
    attachment && readAttachment(attachment),
  ]);
  const t = await getTranslations("errors");
  const fields: Record<string, string> = {};
  if (picture && !webp) fields.picture = t("picture");
  if (attachment && !document) fields.attachment = t("attachment");
  if (Object.keys(fields).length > 0) return { state: { error: t("form"), fields, values: keepValues(form) } };
  return { files: { picture: webp, attachment: attachment && document ? { ...document, name: attachment.name.slice(-120) } : null } };
}

/** Écrit avec tous les droits : à n'appeler qu'après une écriture acceptée par la base pour cette personne. */
async function saveFiles(eventId: string, files: Files, form: FormData) {
  const [picture_path, attachment_path] = await Promise.all([
    files.picture && storePicture(eventId, files.picture),
    files.attachment && store("events", eventId, "document", files.attachment.body, files.attachment.type),
  ]);
  const dropPicture = picture_path !== null || form.get("remove_picture") === "on";
  const dropAttachment = attachment_path !== null || form.get("remove_attachment") === "on";
  if (!dropPicture && !dropAttachment) return;
  const db = serviceClient();
  const { data: old } = await db.from("events").select("picture_path, attachment_path").eq("id", eventId).single();
  const { error } = await db
    .from("events")
    .update({
      ...(dropPicture && { picture_path }),
      ...(dropAttachment && { attachment_path, attachment_name: files.attachment?.name ?? null }),
    })
    .eq("id", eventId);
  if (error) throw error;
  await removeFiles("events", [dropPicture && old?.picture_path, dropAttachment && old?.attachment_path].map((path) => path || null));
}

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(eventSchema, form, await getTranslations("errors"));
  if (state) return state;
  const { files, state: refused } = await readFiles(String(form.get("group_id")), form);
  if (!files) return refused ?? {};
  const { data: event, error } = await (await supabase())
    .from("events")
    .insert({ ...data, group_id: String(form.get("group_id")) })
    .select("id, slug")
    .single();
  if (error) return { error: await explain(error), values: keepValues(form) };
  await saveFiles(event.id, files, form);
  return redirect({ href: `/event/${event.slug}`, locale: await getLocale() });
}

export async function updateEvent(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(eventSchema, form, await getTranslations("errors"));
  if (state) return state;
  const { data: current } = await (await supabase()).from("events").select("group_id").eq("id", id).maybeSingle();
  const { files, state: refused } = await readFiles(current?.group_id ?? "", form);
  if (!files) return refused ?? {};
  const { data: rows, error } = await (await supabase()).from("events").update(data).eq("id", id).select("id, slug");
  const event = rows?.[0];
  if (!event) return { error: await explain(error ?? { code: "PT403", message: "" }), values: keepValues(form) };
  await saveFiles(event.id, files, form);
  return redirect({ href: `/event/${event.slug}`, locale: await getLocale() });
}

export async function deleteEvent(id: string): Promise<FormState> {
  const files = await eventFiles({ column: "id", value: id });
  const { data, error } = await (await supabase()).from("events").delete().eq("id", id).select("group:groups(slug)");
  const deleted = data?.[0];
  if (!deleted) return { error: await explain(error ?? { code: "PT403", message: "" }) };
  await removeFiles("events", files);
  return redirect({ href: `/group/${deleted.group.slug}`, locale: await getLocale() });
}

export async function setParticipation(id: string, going: boolean): Promise<FormState> {
  const table = (await supabase()).from("event_participants");
  if (going) return finish(table.insert({ event_id: id }));
  const { data } = await (await supabase()).auth.getClaims();
  return finish(table.delete().eq("event_id", id).eq("user_id", data?.claims.sub ?? ""));
}

export async function setFavoriteEvent(id: string, favorite: boolean): Promise<FormState> {
  const table = (await supabase()).from("favorite_events");
  return finish(favorite ? table.insert({ event_id: id }) : table.delete().eq("event_id", id));
}
