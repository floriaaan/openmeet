"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { usePathname, useRouter } from "@/i18n/navigation";

/** Demande la position seulement au clic, et ne garde qu'une valeur arrondie à environ un kilomètre. */
export function NearMe({ labels }: { labels: { near: string; clear: string; failed: string } }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [state, setState] = useState<"idle" | "waiting" | "failed">("idle");
  const active = params.has("lat");

  const go = (change: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    change(next);
    router.push(`${pathname}?${next}`);
  };
  const locate = () => {
    if (active) {
      return go((next) => {
        next.delete("lat");
        next.delete("lon");
      });
    }
    setState("waiting");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState("idle");
        go((next) => {
          next.set("lat", coords.latitude.toFixed(2));
          next.set("lon", coords.longitude.toFixed(2));
        });
      },
      () => setState("failed"),
      { timeout: 10_000 },
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button tone={active ? "solid" : "outline"} onClick={locate} disabled={state === "waiting"}>
        <Icon name="pin" size={20} />
        {active ? labels.clear : labels.near}
      </Button>
      <span role="status">{state === "failed" && labels.failed}</span>
    </div>
  );
}
