import "server-only";
import { getTranslations } from "next-intl/server";
import type { ErrorKey } from "@/lib/form";

const KNOWN: Record<string, ErrorKey> = {
  PT401: "signInRequired",
  "42501": "forbidden",
  PT403: "forbidden",
  PT404: "notFound",
  PT429: "tooMany",
};
const KNOWN_MESSAGES: Record<string, ErrorKey> = {
  last_admin: "lastAdmin",
  owner_cannot_leave: "ownerCannotLeave",
  no_common_group: "noCommonGroup",
  invalid_members: "invalidMembers",
};

/** Traduit une erreur de la base en phrase utile, sans montrer de détail technique. */
export async function explain(error: { code?: string; message: string }): Promise<string> {
  const t = await getTranslations("errors");
  const key = KNOWN_MESSAGES[error.message] ?? KNOWN[error.code ?? ""];
  if (key) return t(key);
  console.error("Erreur inattendue :", error.code, error.message);
  return t("unexpected");
}
