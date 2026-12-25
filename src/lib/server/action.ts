import "server-only";
import { getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import type { FormState } from "@/lib/form";
import { explain } from "./errors";

type Answer = { error: { code?: string; message: string } | null; data?: unknown };

/** Fin commune des actions simples : message si la base refuse, page rafraîchie sinon. */
export async function finish(answer: PromiseLike<Answer>, ok?: string): Promise<FormState> {
  const { error, data } = await answer;
  if (error) return { error: await explain(error) };
  // La base ne signale pas une ligne invisible : rien de modifié veut dire « pas le droit ».
  if (Array.isArray(data) && data.length === 0) return { error: (await getTranslations("errors"))("forbidden") };
  refresh();
  return { ok };
}
