"use client";

import { useEffect } from "react";

export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") void navigator.serviceWorker?.register("/sw.js").catch((error) => console.warn("Mode hors ligne indisponible :", error));
  }, []);
  return null;
}
