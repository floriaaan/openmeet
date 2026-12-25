"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { keepValues, type FormState } from "@/lib/form";
import { finish } from "@/lib/server/action";
import type { Message } from "@/lib/server/chat";
import { explain } from "@/lib/server/errors";
import { supabase } from "@/lib/server/supabase";

const content = z.string().trim().min(1, "required").max(4000, "tooLong");

export async function startConversation(_: FormState, form: FormData): Promise<FormState> {
  const [t, message] = [await getTranslations("errors"), content.safeParse(form.get("message"))];
  if (!message.success) {
    const tooLong = message.error.issues[0]?.message === "tooLong";
    return { error: t("form"), fields: { message: t(tooLong ? "tooLong" : "required") }, values: keepValues(form) };
  }
  const members = z.array(z.uuid()).min(1).max(20).safeParse(form.getAll("members"));
  if (!members.success) return { error: t("invalidMembers"), values: keepValues(form) };
  const { data, error } = await (await supabase()).rpc("start_conversation", {
    member_ids: members.data,
    first_message: message.data,
  });
  if (error) return { error: await explain(error), values: keepValues(form) };
  return redirect({ href: `/chat/${data}`, locale: await getLocale() });
}

export async function sendMessage(conversationId: string, text: string): Promise<{ message?: Message; error?: string }> {
  const parsed = content.safeParse(text);
  if (!parsed.success) return { error: (await getTranslations("errors"))(text.trim() ? "tooLong" : "required") };
  const { data, error } = await (await supabase())
    .from("messages")
    .insert({ conversation_id: conversationId, content: parsed.data })
    .select("id, sender_id, content, created_at")
    .single();
  if (error?.code === "42501") {
    const members = await (await supabase()).from("conversation_members").select("user_id").eq("conversation_id", conversationId).limit(2);
    const alone = (members.data?.length ?? 0) < 2;
    return { error: alone ? (await getTranslations("chat"))("aloneText") : (await getTranslations("errors"))("noCommonGroup") };
  }
  if (error) return { error: await explain(error) };
  refresh();
  return { message: data };
}

export async function deleteMessage(id: number): Promise<FormState> {
  return finish((await supabase()).from("messages").delete().eq("id", id).select("id"));
}

export async function leaveConversation(id: string): Promise<FormState> {
  const { error } = await (await supabase()).rpc("leave_conversation", { target_conversation: id });
  if (error) return { error: await explain(error) };
  return redirect({ href: "/chat", locale: await getLocale() });
}

// Reçoit la connexion au lieu de l'attendre ici : « await » lancerait la requête avant son dernier filtre.
const readNow = (db: Awaited<ReturnType<typeof supabase>>) =>
  db.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);

/** Appelé quand la discussion est réellement affichée, jamais par un simple préchargement de la page. */
export async function markConversationRead(id: string): Promise<void> {
  const { data } = await readNow(await supabase()).eq("conversation_id", id).select("id");
  if (data?.length) refresh();
}

export async function markAllRead(): Promise<FormState> {
  return finish(readNow(await supabase()));
}

export async function openNotification(id: number, href: string): Promise<void> {
  await readNow(await supabase()).eq("id", id);
  redirect({ href, locale: await getLocale() });
}
