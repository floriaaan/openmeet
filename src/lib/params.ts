import { z } from "zod";
import { CATEGORIES } from "./categories";
import { isDayKey } from "./dates";

/** Filtres lus dans l'adresse. Une valeur invalide est ignorée, jamais transmise à la base. */
const schema = z.object({
  category: z.enum(CATEGORIES).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).catch(1),
  lat: z.coerce.number().min(-90).max(90).optional().catch(undefined),
  lon: z.coerce.number().min(-180).max(180).optional().catch(undefined),
  day: z.string().refine(isDayKey).optional().catch(undefined),
  week: z.string().refine(isDayKey).optional().catch(undefined),
  group: z.string().max(200).optional().catch(undefined),
  meetup: z.string().trim().max(300).optional().catch(undefined),
  all: z.literal("1").optional().catch(undefined),
  q: z.string().trim().max(100).catch(""),
});

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readFilters(searchParams: SearchParams) {
  const { lat, lon, ...rest } = schema.parse(await searchParams);
  const near = lat !== undefined && lon !== undefined ? { lat, lon } : undefined;
  /** Pour reconstruire l'adresse avec un filtre de plus ou de moins. */
  const query = { category: rest.category, lat: near && String(lat), lon: near && String(lon) };
  return { ...rest, near, query };
}

/** Garde seulement les filtres remplis. */
export const present = (query: Record<string, string | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])));
