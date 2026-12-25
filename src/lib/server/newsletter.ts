import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "./env";

/** Le code n'est gardé que sous forme d'empreinte : une copie de la base ne permet pas de confirmer à la place des gens. */
const fingerprint = (token: string) => `\\x${createHash("sha256").update(token).digest("hex")}`;

export function newToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, token_hash: fingerprint(token), token_expires_at: new Date(Date.now() + 48 * 3_600_000).toISOString() };
}

export const tokenHash = fingerprint;

const sign = (id: string) => createHmac("sha256", env().APP_SECRET).update(`newsletter:${id}`).digest("base64url");

/** Lien de désinscription : sans durée limite, valable pour une seule adresse. */
export const leaveCode = (id: string) => `${id}.${sign(id)}`;

export function readLeaveCode(code: string): string | null {
  const [id = "", signature = ""] = code.split(".");
  if (!z.uuid().safeParse(id).success) return null;
  const [given, expected] = [Buffer.from(signature), Buffer.from(sign(id))];
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
