"use server";

import { getTranslations } from "next-intl/server";
import { parseForm, type FormState } from "@/lib/form";
import { reportSchema } from "@/lib/schemas";
import { explain } from "@/lib/server/errors";
import { supabase } from "@/lib/server/supabase";

export type ReportTarget =
  | { group_id: string }
  | { event_id: string }
  | { reported_user_id: string }
  | { message_id: number };

export async function report(target: ReportTarget, _: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(reportSchema, form, await getTranslations("errors"));
  if (state) return state;
  const { error } = await (await supabase()).from("reports").insert({ ...data, ...target });
  if (error) return { error: await explain(error) };
  return { ok: (await getTranslations("report"))("sent") };
}
