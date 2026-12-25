import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { env } from "./env";

/** Les cookies de session sont illisibles par le JavaScript de la page : une faille d'affichage ne peut pas les voler. */
export const createSessionClient = (methods: CookieMethodsServer) =>
  createServerClient<Database>(env().SUPABASE_INTERNAL_URL, env().SUPABASE_ANON_KEY, {
    cookies: methods,
    cookieOptions: {
      name: "openmeet-session",
      httpOnly: true,
      sameSite: "lax",
      secure: env().SITE_URL.startsWith("https:"),
      path: "/",
    },
  });

/** Base vue avec les droits de la personne connectée, ou d'un visiteur. */
export const supabase = cache(async () => {
  const store = await cookies();
  return createSessionClient({
    getAll: () => store.getAll(),
    setAll: (list) => {
      try {
        for (const { name, value, options } of list) store.set(name, value, options);
      } catch {
        // Une page ne peut pas écrire de cookie : src/proxy.ts a déjà renouvelé la session avant elle.
      }
    },
  });
});

/** Tous les droits : à réserver aux actions que le serveur contrôle lui-même. */
export const serviceClient = cache(() =>
  createClient<Database>(env().SUPABASE_INTERNAL_URL, env().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }),
);
