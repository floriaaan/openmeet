"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { keepValues, parseForm, type FormState } from "@/lib/form";
import { newsletterNameSchema, newsletterSchema } from "@/lib/schemas";
import { env } from "@/lib/server/env";
import { sendMail } from "@/lib/server/mail";
import { leaveCode, newToken, readLeaveCode, tokenHash } from "@/lib/server/newsletter";
import { visitorIp, withinLimit } from "@/lib/server/rate-limit";
import { serviceClient } from "@/lib/server/supabase";

const HOUR = 3600;

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const [t, news, locale] = await Promise.all([getTranslations("errors"), getTranslations("newsletter"), getLocale()]);
  const { data, state } = parseForm(newsletterSchema, form, t);
  if (state) return state;
  const allowed = await Promise.all([
    withinLimit("newsletter-ip", await visitorIp(), 10, HOUR),
    withinLimit("newsletter-email", data.email, 3, HOUR),
  ]);
  if (allowed.includes(false)) return { error: t("tooMany"), values: keepValues(form) };

  const table = () => serviceClient().from("newsletter_subscriptions");
  // Même réponse pour une adresse déjà inscrite : personne ne peut savoir qui est abonné.
  const done = { ok: news("sent") };
  const { data: known } = await table().select("verified_at").eq("email", data.email).maybeSingle();
  if (known?.verified_at) return done;
  const { token, ...secret } = newToken();
  const { data: row, error } = await table().upsert({ ...data, locale, ...secret }, { onConflict: "email" }).select("id").single();
  if (error) {
    console.error("Inscription à la newsletter :", error.message);
    return { error: t("unexpected"), values: keepValues(form) };
  }
  const page = env().SITE_URL + getPathname({ href: "/tools/newsletter/verifyEmail", locale });
  const leave = `${page}?leave=${leaveCode(row.id)}`;
  const sent = await sendMail({
    to: data.email,
    subject: news("mailSubject"),
    text: [news("mailText"), `${page}?token=${token}`, news("mailIgnore"), `${news("mailLeave")}\n${leave}`].join("\n\n"),
    unsubscribe: leave,
  });
  return sent ? done : { error: t("mail"), values: keepValues(form) };
}

export async function confirmSubscription(token: string, _: FormState, form: FormData): Promise<FormState> {
  const t = await getTranslations("errors");
  const { data, state } = parseForm(newsletterNameSchema, form, t);
  if (state) return state;
  const now = new Date().toISOString();
  const { data: rows } = await serviceClient()
    .from("newsletter_subscriptions")
    .update({ name: data.name || null, verified_at: now, token_hash: null, token_expires_at: null })
    .eq("token_hash", tokenHash(token))
    .gt("token_expires_at", now)
    .select("id");
  return rows?.length ? { ok: (await getTranslations("newsletter"))("confirmed") } : { error: t("linkExpired") };
}

export async function leaveNewsletter(code: string): Promise<FormState> {
  const id = readLeaveCode(code);
  if (!id) return { error: (await getTranslations("errors"))("linkExpired") };
  const { error } = await serviceClient().from("newsletter_subscriptions").delete().eq("id", id);
  if (error) return { error: (await getTranslations("errors"))("unexpected") };
  return { ok: (await getTranslations("newsletter"))("left") };
}
