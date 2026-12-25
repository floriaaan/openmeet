import type { z } from "zod";
import en from "../../messages/en.json";

export type ErrorKey = keyof typeof en.errors;
const isErrorKey = (message: string): message is ErrorKey => message in en.errors;

/** Ce qu'une action renvoie au formulaire : un message, des erreurs par champ, et la saisie à conserver. */
export type FormState = {
  error?: string;
  ok?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

const NEVER_SENT_BACK = /password/i;

/** Contrôle un formulaire. Les messages du schéma sont des clés de « errors » dans messages/*.json. */
export function parseForm<T extends z.ZodType>(
  schema: T,
  form: FormData,
  t: (key: ErrorKey) => string,
): { data: z.infer<T>; state?: undefined } | { data?: undefined; state: FormState } {
  const raw = Object.fromEntries(form);
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data };
  const fields: Record<string, string> = {};
  for (const { path, message } of result.error.issues) fields[String(path[0])] ??= t(isErrorKey(message) ? message : "required");
  return { state: { error: t("form"), fields, values: keepValues(form) } };
}

export const keepValues = (form: FormData): Record<string, string> =>
  Object.fromEntries(
    [...form].filter((entry): entry is [string, string] => typeof entry[1] === "string" && !NEVER_SENT_BACK.test(entry[0])),
  );
