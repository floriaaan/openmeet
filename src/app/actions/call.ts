"use server";

import { getTranslations } from "next-intl/server";
import { callAccess, callToken } from "@/lib/server/call";
import { getEvent } from "@/lib/server/queries";
import { getViewer } from "@/lib/server/viewer";

export async function joinCall(slug: string): Promise<{ token?: string; error?: string }> {
  const [t, viewer, event] = await Promise.all([getTranslations("call"), getViewer(), getEvent(slug)]);
  if (!viewer || !event) return { error: t("only") };
  const access = await callAccess(event, viewer);
  return access === "open" ? { token: await callToken(event, viewer) } : { error: t(access) };
}
