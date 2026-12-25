import { z } from "zod";
import { CATEGORIES } from "./categories";
import { fromLocalInput, isTimeZone } from "./dates";

/** Règles de saisie, contrôlées par le serveur. Chaque message est une clé de « errors » dans messages/*.json. */
export const email = z.string().trim().toLowerCase().max(254, "email").pipe(z.email("email"));
export const password = z.string().min(10, "passwordLength").max(72, "passwordLength").refine((value) => new TextEncoder().encode(value).length <= 72, "passwordLength");
export const fullName = z.string().trim().min(1, "required").max(80, "tooLong");

export const signInSchema = z.object({ email, password: z.string().min(1, "required").max(200, "required") });
export const signUpSchema = z.object({ full_name: fullName, email, password });
export const forgotSchema = z.object({ email });
export const newPasswordSchema = z.object({ password });

const text = (max: number) => z.string().trim().max(max, "tooLong").default("");
const checkbox = z.literal("on").optional().transform((value) => value === "on");
const coordinate = (limit: number) =>
  z.literal("").transform(() => null).or(z.coerce.number().min(-limit).max(limit)).default(null);

const place = {
  location_label: text(200).transform((value) => value || null),
  latitude: coordinate(90),
  longitude: coordinate(180),
};

export const groupSchema = z.object({
  name: z.string().trim().min(2, "tooShort").max(80, "tooLong"),
  description: text(5000),
  category_id: z.enum(CATEGORIES, "required"),
  tags: text(300).transform((value) => [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))]).refine((tags) => tags.length <= 10, "tooManyTags"),
  is_private: checkbox,
  ...place,
});

export const eventSchema = z
  .object({
    name: z.string().trim().min(2, "tooShort").max(120, "tooLong"),
    description: text(10_000),
    category_id: z.enum(CATEGORIES, "required"),
    starts_at: z.string().min(1, "required"),
    ends_at: z.string().default(""),
    time_zone: z.string().refine(isTimeZone, "timeZone"),
    external_url: z.literal("").transform(() => null).or(z.url({ protocol: /^https$/, error: "httpsUrl" }).max(500, "tooLong")).default(null),
    is_private: checkbox,
    ...place,
  })
  // Vérifié même si un autre champ est faux, pour montrer toutes les erreurs en une fois.
  .refine(({ starts_at, ends_at }) => !starts_at || !ends_at || ends_at > starts_at, {
    path: ["ends_at"],
    error: "endBeforeStart",
    when: () => true,
  })
  .transform((event, context) => {
    const starts = fromLocalInput(event.starts_at, event.time_zone);
    const ends = event.ends_at ? fromLocalInput(event.ends_at, event.time_zone) : null;
    if (!starts) context.addIssue({ code: "custom", path: ["starts_at"], message: "date" });
    if (event.ends_at && !ends) context.addIssue({ code: "custom", path: ["ends_at"], message: "date" });
    if (starts && ends && ends <= starts) context.addIssue({ code: "custom", path: ["ends_at"], message: "endBeforeStart" });
    return { ...event, starts_at: starts?.toISOString() ?? "", ends_at: ends?.toISOString() ?? null };
  });

export const REPORT_REASONS = ["spam", "harassment", "inappropriate", "fraud", "other"] as const;
export const reportSchema = z.object({ reason: z.enum(REPORT_REASONS, "required"), details: text(2000) });

export const profileSchema = z.object({ full_name: fullName, bio: text(500) });
export const phoneSchema = z.object({
  phone: z.string().trim().regex(/^(\+?[0-9 ().-]{6,25})?$/, "phone").transform((value) => value || null),
});
const current_password = z.string().max(200, "required").default("");
export const emailChangeSchema = z.object({ email, current_password });
export const passwordChangeSchema = z.object({ password, current_password });
export const adminEmailSchema = z.object({ email });
export const alertSchema = z.object({
  title: z.string().trim().min(1, "required").max(120, "tooLong"),
  body: text(500),
  level: z.enum(["info", "warning"], "required"),
});

export const newsletterSchema = z.object({ email: email.transform((value) => value.toLowerCase()) });
export const newsletterNameSchema = z.object({ name: z.string().trim().max(80, "tooLong").default("") });
