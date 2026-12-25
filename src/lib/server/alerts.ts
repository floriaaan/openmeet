import "server-only";
import { unstable_cache } from "next/cache";
import { serviceClient } from "./supabase";

export const ALERTS_TAG = "alerts";

/** Annonces affichées sur toutes les pages : gardées une minute en mémoire pour ne pas interroger la base à chaque visite. */
export const listAlerts = unstable_cache(
  async () => {
    const { data } = await serviceClient()
      .from("alerts")
      .select("id, title, body, level")
      .eq("is_active", true)
      .order("id", { ascending: false })
      .limit(5);
    return data ?? [];
  },
  [ALERTS_TAG],
  { revalidate: 60, tags: [ALERTS_TAG] },
);
