import { z } from "zod";

/** Accepte seulement une page publique de groupe ou d'événement, et n'en garde que le chemin. */
export function meetupPath(address: string): string | null {
  const url = URL.canParse(address) ? new URL(address) : null;
  if (!url || url.protocol !== "https:" || url.port || url.username || url.password) return null;
  if (url.hostname !== "www.meetup.com" && url.hostname !== "meetup.com") return null;
  return /^\/([a-z]{2}(-[A-Z]{2})?\/)?[\w-]{3,100}(\/events\/\w{5,40})?\/?$/.test(url.pathname) ? url.pathname : null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (value: string) =>
  value.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,6}));/gi, (all, decimal, hex, name) => {
    const code = decimal ? Number(decimal) : hex ? parseInt(hex, 16) : 0;
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : (ENTITIES[name] ?? all);
  });

const text = (max: number) => z.string().transform((value) => decode(value).trim().slice(0, max));
const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);
const coordinate = z.coerce.number().min(-180).max(180);
const address = z
  .object({ streetAddress: optional(z.string()), addressLocality: optional(z.string()), addressCountry: optional(z.string()) })
  .transform((parts) => [parts.streetAddress, parts.addressLocality, parts.addressCountry])
  .or(z.string().transform((value) => [value]));
const place = z.object({
  name: optional(z.string()),
  address: optional(address),
  geo: optional(z.object({ latitude: coordinate.min(-90).max(90), longitude: coordinate })),
});
const event = z.object({
  "@type": z.string().regex(/Event$/),
  name: text(120),
  description: optional(text(10_000)),
  startDate: z.coerce.date(),
  endDate: optional(z.coerce.date()),
  location: optional(place),
});
const group = z.object({ "@type": z.literal("Organization"), name: text(80), description: optional(text(5000)) });

/** Fiches descriptives (JSON-LD) que la page publie pour les moteurs de recherche. */
function descriptions(html: string): unknown[] {
  return html.split("application/ld+json").slice(1, 20).flatMap((part) => {
    const [start, end] = [part.indexOf(">") + 1, part.indexOf("</script>")];
    try {
      const value: unknown = JSON.parse(part.slice(start, end));
      return Array.isArray(value) ? value : [value];
    } catch {
      return [];
    }
  });
}

const firstMatch = <T extends z.ZodType>(schema: T, values: unknown[]): z.infer<T> | undefined =>
  values.map((value) => schema.safeParse(value).data).find((data) => data !== undefined);

export function readMeetupEvent(html: string) {
  const found = firstMatch(event, descriptions(html));
  if (!found) return null;
  const { location } = found;
  const label = [...new Set([location?.name, ...(location?.address ?? [])])].filter(Boolean).join(", ");
  return {
    name: found.name,
    description: found.description ?? "",
    starts_at: found.startDate.toISOString(),
    ends_at: found.endDate?.toISOString() ?? null,
    location_label: label ? decode(label).slice(0, 200) : null,
    latitude: location?.geo?.latitude ?? null,
    longitude: location?.geo?.longitude ?? null,
  };
}

export function readMeetupGroup(html: string) {
  const found = firstMatch(group, descriptions(html).filter((value) => !/^meetup$/i.test(String((value as { name?: unknown } | null)?.name))));
  return found ? { name: found.name, description: found.description ?? "" } : null;
}
