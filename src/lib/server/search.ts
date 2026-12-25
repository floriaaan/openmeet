import "server-only";
import { z } from "zod";
import type { Category } from "@/lib/categories";
import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";
import { env } from "./env";
import { getEventsByIds, getGroupsByIds } from "./queries";
import { serviceClient } from "./supabase";

const INDEXES = {
  groups: { searchableAttributes: ["name", "tags", "categoryNames", "location", "description"] },
  events: { searchableAttributes: ["name", "group", "categoryNames", "location", "description"], filterableAttributes: ["starts"] },
};
type Index = keyof typeof INDEXES;

async function meili(method: string, path: string, body?: unknown): Promise<unknown> {
  const { MEILI_URL, MEILI_MASTER_KEY } = env();
  const response = await fetch(`${MEILI_URL}${path}`, {
    method,
    headers: { "content-type": "application/json", authorization: `Bearer ${MEILI_MASTER_KEY}` },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Meilisearch : ${response.status} ${(await response.text()).slice(0, 200)}`);
  return response.status === 204 ? null : response.json();
}

const hits = z.object({ results: z.array(z.object({ hits: z.array(z.object({ id: z.string() })) })) });

/** Le moteur ne donne que des identifiants : la base relit ensuite les fiches avec les droits de la personne. */
export async function search(q: string) {
  const query = (indexUid: Index, filter?: string) => ({ indexUid, q, filter, limit: 24, attributesToRetrieve: ["id"] });
  const answer = await meili("POST", "/multi-search", {
    queries: [query("groups"), query("events", `starts > ${Math.floor(Date.now() / 1000)}`)],
  }).catch((error: Error) => {
    console.error("Recherche indisponible :", error.message);
    return null;
  });
  if (!answer) return null;
  const [groups, events] = hits.parse(answer).results.map((result) => result.hits.map(({ id }) => id));
  const [groupCards, eventCards] = await Promise.all([getGroupsByIds(groups ?? []), getEventsByIds(events ?? [])]);
  return { groups: groupCards, events: eventCards };
}

const document = z.looseObject({ category: z.string() });

/** Transmet au moteur ce qui a changé. Une ligne ne quitte la file qu'une fois acceptée par le moteur. */
async function syncOnce(): Promise<number> {
  const db = serviceClient();
  const { data, error } = await db.rpc("search_changes", { max_items: 500 });
  if (error) throw new Error(error.message);
  if (data.length === 0) return 0;
  for (const index of Object.keys(INDEXES) as Index[]) {
    // Une même fiche peut avoir changé plusieurs fois : seul son dernier état compte.
    const latest = new Map(data.filter(({ kind }) => kind === index).map((row) => [row.item_id, row.doc]));
    const gone = [...latest].filter(([, doc]) => doc === null).map(([id]) => id);
    const changed = [...latest.values()].filter((doc) => doc !== null).map((doc) => {
      const fields = document.parse(doc);
      const category = fields.category as Category;
      return { ...fields, categoryNames: [en.categories[category], fr.categories[category]] };
    });
    if (gone.length > 0) await meili("POST", `/indexes/${index}/documents/delete-batch`, gone);
    if (changed.length > 0) await meili("PUT", `/indexes/${index}/documents?primaryKey=id`, changed);
  }
  await db.rpc("search_done", { done: data.map(({ seq }) => seq) });
  return data.length;
}

const stats = z.object({ indexes: z.record(z.string(), z.object({ numberOfDocuments: z.number() })) });

/** Prépare le moteur. S'il est vide (première installation, données perdues), tout est remis en file. */
async function prepare() {
  const { indexes } = stats.parse(await meili("GET", "/stats"));
  for (const [index, settings] of Object.entries(INDEXES)) {
    if (!indexes[index]) await meili("POST", "/indexes", { uid: index, primaryKey: "id" });
    await meili("PATCH", `/indexes/${index}/settings`, settings);
  }
  if (Object.values(indexes).every(({ numberOfDocuments }) => numberOfDocuments === 0)) {
    await serviceClient().rpc("search_queue_everything");
  }
}

const EVERY = 2_000;
const AFTER_FAILURE = 30_000;

/** Tourne tant que le serveur vit. Une panne du moteur est réessayée, sans jamais gêner le site. */
export async function keepSearchInSync() {
  let ready = false;
  for (;;) {
    let wait = EVERY;
    try {
      if (!ready) await prepare();
      ready = true;
      if ((await syncOnce()) === 500) wait = 0;
    } catch (error) {
      ready = false;
      wait = AFTER_FAILURE;
      console.error("Synchronisation de la recherche :", (error as Error).message);
    }
    await new Promise((resolve) => setTimeout(resolve, wait).unref());
  }
}
