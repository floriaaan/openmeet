"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { updateTag } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { adminEmailSchema, alertSchema } from "@/lib/schemas";
import { deleteWithFiles } from "@/lib/server/account";
import { finish } from "@/lib/server/action";
import { ALERTS_TAG } from "@/lib/server/alerts";
import { explain } from "@/lib/server/errors";
import { supabase } from "@/lib/server/supabase";

// Chaque fonction de la base vérifie elle-même que l'appelant est admin.

export async function addAdmin(_: FormState, form: FormData): Promise<FormState> {
  const t = await getTranslations("errors");
  const { data, state } = parseForm(adminEmailSchema, form, t);
  if (state) return state;
  const { error } = await (await supabase()).rpc("admin_add", data);
  if (error) return { error: error.code === "PT404" ? t("noAccount") : await explain(error), values: keepValues(form) };
  return finish(Promise.resolve({ error: null }), (await getTranslations("common"))("saved"));
}

export async function removeAdmin(target: string): Promise<FormState> {
  return finish((await supabase()).rpc("admin_remove", { target }));
}

export async function resolveReport(report: number): Promise<FormState> {
  return finish((await supabase()).rpc("admin_resolve_report", { report }));
}

export async function openReport(report: number): Promise<FormState> {
  const { data, error } = await (await supabase()).rpc("admin_open_report", { report });
  if (error) return { error: await explain(error) };
  return redirect({ href: data, locale: await getLocale() });
}

export async function deleteUser(target: string): Promise<FormState> {
  const db = await supabase();
  return finish(deleteWithFiles(target, () => db.rpc("admin_delete_user", { target })).then((error) => ({ error })));
}

export async function publishAlert(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(alertSchema, form, await getTranslations("errors"));
  if (state) return state;
  const { error } = await (await supabase()).from("alerts").insert(data);
  if (error) return { error: await explain(error), values: keepValues(form) };
  updateTag(ALERTS_TAG);
  return { ok: (await getTranslations("admin"))("published") };
}

export async function deleteAlert(id: number): Promise<FormState> {
  const state = await finish((await supabase()).from("alerts").delete().eq("id", id).select("id"));
  if (!state.error) updateTag(ALERTS_TAG);
  return state;
}
