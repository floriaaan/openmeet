"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { groupSchema } from "@/lib/schemas";
import { finish } from "@/lib/server/action";
import { env } from "@/lib/server/env";
import { explain } from "@/lib/server/errors";
import { eventFiles, removeFiles } from "@/lib/server/files";
import { supabase } from "@/lib/server/supabase";

// Les identifiants viennent du navigateur : c'est la base qui vérifie les droits à chaque appel.

export async function createGroup(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(groupSchema, form, await getTranslations("errors"));
  if (state) return state;
  const { data: group, error } = await (await supabase()).from("groups").insert(data).select("slug").single();
  if (error) return { error: await explain(error), values: keepValues(form) };
  return redirect({ href: `/group/${group.slug}`, locale: await getLocale() });
}

export async function updateGroup(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(groupSchema, form, await getTranslations("errors"));
  if (state) return state;
  const query = (await supabase()).from("groups").update(data).eq("id", id).select("id");
  return { ...(await finish(query, (await getTranslations("common"))("saved"))), values: keepValues(form) };
}

export async function deleteGroup(id: string): Promise<FormState> {
  const files = await eventFiles({ column: "group_id", value: id });
  const { data, error } = await (await supabase()).from("groups").delete().eq("id", id).select("id");
  if (error || data.length === 0) return { error: await explain(error ?? { code: "PT403", message: "" }) };
  await removeFiles("events", files);
  return redirect({ href: "/group/settings", locale: await getLocale() });
}

export async function joinGroup(slug: string): Promise<FormState> {
  return finish((await supabase()).rpc("join_group", { group_slug: slug }));
}

export async function leaveGroup(id: string): Promise<FormState> {
  return finish((await supabase()).rpc("leave_group", { target_group: id }));
}

export async function acceptMember(groupId: string, userId: string): Promise<FormState> {
  return finish((await supabase()).rpc("accept_member", { target_group: groupId, target_user: userId }));
}

export async function removeMember(groupId: string, userId: string): Promise<FormState> {
  return finish((await supabase()).rpc("remove_member", { target_group: groupId, target_user: userId }));
}

export async function setMemberRole(groupId: string, userId: string, role: "member" | "organizer"): Promise<FormState> {
  return finish(
    (await supabase()).rpc("set_member_role", { target_group: groupId, target_user: userId, new_role: role }),
  );
}

/** Le lien n'est montré qu'ici : la base n'en garde qu'une empreinte. */
export async function createInvite(groupId: string): Promise<FormState> {
  const { data, error } = await (await supabase()).rpc("create_invite", { target_group: groupId });
  if (error) return { error: await explain(error) };
  const t = await getTranslations("group");
  return { ok: `${t("inviteReady")} ${env().SITE_URL}/group/invite/${data}` };
}

export async function revokeInvites(groupId: string): Promise<FormState> {
  const ok = (await getTranslations("group"))("inviteRevoked");
  return finish((await supabase()).rpc("revoke_invites", { target_group: groupId }), ok);
}

export async function acceptInvite(token: string): Promise<FormState> {
  const { data, error } = await (await supabase()).rpc("accept_invite", { token });
  if (error) return { error: error.code === "PT404" ? (await getTranslations("errors"))("linkExpired") : await explain(error) };
  return redirect({ href: `/group/${data}`, locale: await getLocale() });
}

export async function setFavoriteGroup(id: string, favorite: boolean): Promise<FormState> {
  const table = (await supabase()).from("favorite_groups");
  return finish(favorite ? table.insert({ group_id: id }) : table.delete().eq("group_id", id));
}
