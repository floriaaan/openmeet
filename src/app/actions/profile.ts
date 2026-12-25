"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import { redirect } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { emailChangeSchema, passwordChangeSchema, phoneSchema, profileSchema } from "@/lib/schemas";
import { deleteWithFiles, myAccount, passwordProblem } from "@/lib/server/account";
import { finish } from "@/lib/server/action";
import { explain } from "@/lib/server/errors";
import { mayUpload, removeFiles, sentFile, store, toWebp } from "@/lib/server/files";
import { serviceClient, supabase } from "@/lib/server/supabase";
import { getViewer } from "@/lib/server/viewer";

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const [t, viewer] = [await getTranslations("errors"), await getViewer()];
  if (!viewer) return { error: t("signInRequired") };
  const { data, state } = parseForm(profileSchema, form, t);
  if (state) return state;
  const photo = sentFile(form.get("photo"));
  if (photo && !(await mayUpload(viewer.id))) return { error: t("tooMany"), values: keepValues(form) };
  const webp = photo && (await toWebp(photo, 320, 320));
  if (photo && !webp) return { error: t("form"), fields: { photo: t("picture") }, values: keepValues(form) };
  const { error } = await (await supabase()).from("profiles").update(data).eq("id", viewer.id);
  if (error) return { error: await explain(error), values: keepValues(form) };
  if (webp || form.get("remove_photo") === "on") {
    const avatar_path = webp && (await store("avatars", viewer.id, "photo", webp, "image/webp"));
    // La base refuse ce champ aux navigateurs : seul le serveur, après contrôle de l'image, l'écrit.
    await serviceClient().from("profiles").update({ avatar_path }).eq("id", viewer.id);
    await removeFiles("avatars", [viewer.avatar]);
  }
  refresh();
  return { ok: (await getTranslations("common"))("saved"), values: keepValues(form) };
}

export async function updatePhone(_: FormState, form: FormData): Promise<FormState> {
  const [t, viewer] = [await getTranslations("errors"), await getViewer()];
  if (!viewer) return { error: t("signInRequired") };
  const { data, state } = parseForm(phoneSchema, form, t);
  if (state) return state;
  const query = (await supabase()).from("profile_private").update(data).eq("user_id", viewer.id).select("user_id");
  return { ...(await finish(query, (await getTranslations("common"))("saved"))), values: keepValues(form) };
}

export async function changeEmail(_: FormState, form: FormData): Promise<FormState> {
  const [t, account] = [await getTranslations("errors"), await myAccount()];
  if (!account) return { error: t("signInRequired") };
  const { data, state } = parseForm(emailChangeSchema, form, t);
  if (state) return state;
  const problem = await passwordProblem(account, data.current_password);
  if (problem) {
    return { error: t("form"), fields: { current_password: t(problem) }, values: keepValues(form) };
  }
  const { data: updated, error } = await (await supabase()).auth.updateUser({ email: data.email });
  if (error) {
    const known = { email_exists: "emailTaken", over_email_send_rate_limit: "tooMany" } as const;
    return { error: t(known[error.code as keyof typeof known] ?? "unexpected"), values: keepValues(form) };
  }
  refresh();
  const changed = updated.user.email === data.email;
  return { ok: changed ? (await getTranslations("common"))("saved") : (await getTranslations("profile"))("emailSent") };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const [t, account] = [await getTranslations("errors"), await myAccount()];
  if (!account) return { error: t("signInRequired") };
  const { data, state } = parseForm(passwordChangeSchema, form, t);
  if (state) return state;
  const problem = await passwordProblem(account, data.current_password);
  if (problem) {
    return { error: t("form"), fields: { current_password: t(problem) } };
  }
  const { auth } = await supabase();
  const { error } = await auth.updateUser({ password: data.password });
  if (error) return { error: t(error.code === "same_password" ? "samePassword" : "unexpected") };
  await auth.signOut({ scope: "others" });
  return { ok: (await getTranslations("profile"))("passwordChanged") };
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const [t, account] = [await getTranslations("errors"), await myAccount()];
  if (!account) return { error: t("signInRequired") };
  const problem = await passwordProblem(account, String(form.get("current_password") ?? ""));
  if (problem) {
    return { error: t("form"), fields: { current_password: t(problem) } };
  }
  const db = await supabase();
  const error = await deleteWithFiles(account.id, () => db.rpc("delete_my_account"));
  if (error) return { error: await explain(error) };
  await db.auth.signOut({ scope: "local" });
  return redirect({ href: "/", locale: await getLocale() });
}
