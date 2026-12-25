import { defineRouting } from "next-intl/routing";

/** Anglais sans préfixe, français sous /fr : ces adresses ne doivent pas changer. */
export const routing = defineRouting({
  locales: ["en", "fr"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
});

export type Locale = (typeof routing.locales)[number];
