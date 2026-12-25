"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { redirect as redirectTo } from "next/navigation";
import { getPathname, redirect } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { safePath } from "@/lib/safe-path";
import { forgotSchema, newPasswordSchema, signInSchema, signUpSchema } from "@/lib/schemas";
import { cameFromEmail } from "@/lib/server/account";
import { visitorIp, withinLimit } from "@/lib/server/rate-limit";
import { supabase } from "@/lib/server/supabase";

const QUARTER = 15 * 60;
const HOUR = 60 * 60;

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const [t, locale] = await Promise.all([getTranslations("errors"), getLocale()]);
  const { data, state } = parseForm(signInSchema, form, t);
  if (state) return state;
  const allowed = await Promise.all([
    withinLimit("signin-ip", await visitorIp(), 50, QUARTER),
    withinLimit("signin-email", data.email, 10, QUARTER),
  ]);
  if (allowed.includes(false)) return { error: t("tooMany"), values: keepValues(form) };
  const { error } = await (await supabase()).auth.signInWithPassword(data);
  if (error) {
    const key = error.code === "email_not_confirmed" ? "emailNotConfirmed" : "credentials";
    return { error: t(key), values: keepValues(form) };
  }
  return redirectTo(safePath(form.get("next"), getPathname({ href: "/", locale })));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const [t, locale] = await Promise.all([getTranslations("errors"), getLocale()]);
  const { data, state } = parseForm(signUpSchema, form, t);
  if (state) return state;
  if (!(await withinLimit("signup-ip", await visitorIp(), 10, HOUR))) {
    return { error: t("tooMany"), values: keepValues(form) };
  }
  const { data: created, error } = await (await supabase()).auth.signUp({
    email: data.email,
    password: data.password,
    options: { data: { full_name: data.full_name, locale } },
  });
  if (error) {
    const known = { user_already_exists: "emailTaken", over_email_send_rate_limit: "tooMany" } as const;
    const key = known[error.code as keyof typeof known];
    if (key !== "emailTaken") console.error("Inscription refusée :", error.code);
    return { error: t(key ?? "unexpected"), values: keepValues(form) };
  }
  if (!created.session) return { ok: (await getTranslations("auth"))("checkInbox") };
  return redirectTo(safePath(form.get("next"), getPathname({ href: "/", locale })));
}

/** Même réponse que l'adresse existe ou non : on ne révèle pas qui a un compte. */
export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const t = await getTranslations("errors");
  const { data, state } = parseForm(forgotSchema, form, t);
  if (state) return state;
  const allowed = await Promise.all([
    withinLimit("reset-ip", await visitorIp(), 20, HOUR),
    withinLimit("reset-email", data.email, 3, HOUR),
  ]);
  if (allowed.includes(false)) return { error: t("tooMany"), values: keepValues(form) };
  const { error } = await (await supabase()).auth.resetPasswordForEmail(data.email);
  if (error) console.error("E-mail de réinitialisation non envoyé :", error.code);
  return { ok: (await getTranslations("auth"))("resetSent") };
}

const LINK_TYPES = ["recovery", "email_change", "email"] as const;

/** Le lien reçu par e-mail ouvre une page ; seul ce clic l'utilise, pas un robot qui visite les liens. */
export async function confirmEmailLink(_: FormState, form: FormData): Promise<FormState> {
  const [t, locale] = await Promise.all([getTranslations("errors"), getLocale()]);
  const type = LINK_TYPES.find((value) => value === form.get("type")) ?? "email";
  const { data, error } = await (await supabase()).auth.verifyOtp({ type, token_hash: String(form.get("token_hash")) });
  if (error) return { error: t("linkExpired") };
  // Un changement d'adresse demande deux clics : un depuis l'ancienne adresse, un depuis la nouvelle.
  if (type === "email_change" && !data.session) return { ok: (await getTranslations("auth"))("otherLink") };
  return redirect({ href: type === "recovery" ? "/auth/new-password" : "/", locale });
}

export async function setNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const [t, locale] = await Promise.all([getTranslations("errors"), getLocale()]);
  const { data, state } = parseForm(newPasswordSchema, form, t);
  if (state) return state;
  if (!(await cameFromEmail())) return { error: t("linkExpired") };
  const { auth } = await supabase();
  const { error } = await auth.updateUser({ password: data.password });
  if (error) return { error: t(error.code === "same_password" ? "samePassword" : "unexpected") };
  // Les autres appareils sont déconnectés : utile si le compte avait été volé.
  await auth.signOut({ scope: "others" });
  return redirect({ href: "/", locale });
}

export async function signOut() {
  await (await supabase()).auth.signOut({ scope: "local" });
  redirect({ href: "/", locale: await getLocale() });
}
