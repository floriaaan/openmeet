"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { listen } from "@/lib/realtime";

/** Rafraîchit la page quand une notification arrive, et une fois à la connexion pour rattraper ce qui l'a précédée. */
export function LiveRefresh({ viewer }: { viewer: string }) {
  const router = useRouter();
  useEffect(
    () =>
      listen(
        viewer,
        { table: "notifications", filter: `user_id=eq.${viewer}` },
        { insert: () => router.refresh(), ready: (ready) => ready && router.refresh() },
      ),
    [viewer, router],
  );
  return null;
}
