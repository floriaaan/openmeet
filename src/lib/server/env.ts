import "server-only";
import { z } from "zod";

const schema = z.object({
  SITE_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
  SUPABASE_INTERNAL_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  APP_SECRET: z.string().min(32),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default("no-reply@localhost"),
  CONTACT_EMAIL: z.string().default("contact@openmeet.dev"),
  TIME_ZONE: z.string().default("Europe/Paris"),
  MEILI_URL: z.url().default("http://meilisearch:7700"),
  MEILI_MASTER_KEY: z.string().min(16),
  NOMINATIM_URL: z.url().default("https://nominatim.openstreetmap.org"),
  MEETUP_ORIGIN: z.url().default("https://www.meetup.com"),
  LIVEKIT_API_KEY: z.string().optional(),
  LIVEKIT_API_SECRET: z.string().optional(),
  OIDC_NAME: z.string().default("OpenID Connect"),
  OIDC_ISSUER: z.string().optional(),
  OIDC_CLIENT_ID: z.string().optional(),
  OIDC_CLIENT_SECRET: z.string().optional(),
});

let cached: z.infer<typeof schema> | undefined;

/** Réglages du serveur. Docker Compose transmet une chaîne vide pour un réglage absent. */
export function env() {
  return (cached ??= schema.parse(
    Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== "")),
  ));
}
