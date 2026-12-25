import "server-only";
import { AccessToken } from "livekit-server-sdk";
import { env } from "./env";
import { myPlaceAt, type Event } from "./queries";
import type { Viewer } from "./viewer";

export type CallAccess = "open" | "only" | "over" | "off";

const HOUR = 3_600_000;

/** Qui peut entrer : les participants et les organisateurs, jusqu'à la fin de l'événement (12 h après le début sans heure de fin). */
export async function callAccess(event: Event, viewer: Viewer): Promise<CallAccess> {
  if (!env().LIVEKIT_API_KEY || !env().LIVEKIT_API_SECRET) return "off";
  const end = event.ends_at ? Date.parse(event.ends_at) : Date.parse(event.starts_at) + 12 * HOUR;
  if (end < Date.now()) return "over";
  const { isGoing, isOrganizer } = await myPlaceAt(event.id, event.group_id, viewer.id);
  return isGoing || isOrganizer ? "open" : "only";
}

/** Droit d'entrer dans l'appel de cet événement, et dans aucun autre. Il ne sert qu'à se connecter dans les dix minutes. */
export function callToken(event: Event, viewer: Viewer): Promise<string> {
  const token = new AccessToken(env().LIVEKIT_API_KEY, env().LIVEKIT_API_SECRET, {
    identity: viewer.id,
    name: viewer.name,
    ttl: "10m",
  });
  token.addGrant({ room: event.id, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: false });
  return token.toJwt();
}
