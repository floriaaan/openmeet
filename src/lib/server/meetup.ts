import "server-only";
import { meetupPath } from "@/lib/meetup";
import { env } from "./env";
import { withinLimit } from "./rate-limit";
import type { Viewer } from "./viewer";

const MAX_BYTES = 3 * 1024 * 1024;

/** Lit une page de Meetup. Le site appelé est toujours celui des réglages : l'adresse reçue ne fournit qu'un chemin, contrôlé. */
async function download(path: string): Promise<string | null> {
  const signal = AbortSignal.timeout(8_000);
  for (let hop = 0; hop < 4; hop++) {
    const response = await fetch(new URL(path, env().MEETUP_ORIGIN), {
      redirect: "manual",
      headers: { "user-agent": "OpenMeet (https://github.com/floriaaan/openmeet)", accept: "text/html" },
      signal,
    });
    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      const next = meetupPath(new URL(response.headers.get("location") ?? "", `https://www.meetup.com${path}`).href);
      if (!next) return null;
      path = next;
      continue;
    }
    if (!response.ok || !response.body || !response.headers.get("content-type")?.startsWith("text/html")) return null;
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > MAX_BYTES) return null;
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString("utf8");
  }
  return null;
}

export type MeetupError = "badUrl" | "unavailable" | "notFound";

export async function importFromMeetup<T>(
  viewer: Viewer,
  address: string,
  read: (html: string) => T | null,
): Promise<{ draft: T; url: string; error?: undefined } | { draft?: undefined; error: MeetupError }> {
  const path = meetupPath(address);
  if (!path) return { error: "badUrl" };
  if (!(await withinLimit("meetup", viewer.id, 20, 3600))) return { error: "unavailable" };
  const html = await download(path).catch(() => null);
  if (!html) return { error: "unavailable" };
  const draft = read(html);
  return draft ? { draft, url: `https://www.meetup.com${path}` } : { error: "notFound" };
}
