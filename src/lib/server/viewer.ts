import "server-only";
import { getLocale } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPathname, redirect } from "@/i18n/navigation";
import { supabase } from "./supabase";

export type Viewer = { id: string; name: string; avatar: string | null; isAdmin: boolean; unread: number };

/** La personne connectée. La base vérifie la signature de sa session ; une seule requête par page. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!(await cookies()).getAll().some(({ name }) => name.startsWith("openmeet-session"))) return null;
  const { data } = await (await supabase()).rpc("viewer");
  const row = data?.[0];
  return row
    ? { id: row.id, name: row.full_name, avatar: row.avatar_path, isAdmin: row.is_admin, unread: row.unread_count }
    : null;
});

/** Pour une page qui n'a de sens qu'avec un compte : envoie à la connexion, puis ramène ici. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (viewer) return viewer;
  const [locale, store] = await Promise.all([getLocale(), headers()]);
  const next = store.get("x-path") ?? getPathname({ href: "/", locale });
  return redirect({ href: { pathname: "/auth", query: { next } }, locale });
}

/** Pour l'espace admin : une personne qui n'est pas admin ne sait pas que la page existe. */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!viewer.isAdmin) notFound();
  return viewer;
}
