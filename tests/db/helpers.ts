import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (!process.env.ANON_KEY) loadEnvFile(".env");

/** Port ouvert uniquement par docker-compose.test.yml : ces tests ne peuvent pas viser une vraie base. */
export const TEST_URL = "http://127.0.0.1:8001";

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anonKey = process.env.ANON_KEY!;

export const service = createClient(TEST_URL, process.env.SERVICE_ROLE_KEY!, options);
export const visitor = createClient(TEST_URL, anonKey, options);

export type TestUser = { id: string; email: string; client: SupabaseClient };

export async function createUser(fullName: string): Promise<TestUser> {
  const email = `${randomUUID()}@test.invalid`;
  const password = randomUUID();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  const client = createClient(TEST_URL, anonKey, options);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, email, client };
}

type Result<T> = { data: T; error: { message: string; code?: string } | null };

/** Renvoie les données, ou échoue si la base a refusé. */
export async function ok<T>(request: PromiseLike<Result<T>>): Promise<NonNullable<T>> {
  const { data, error } = await request;
  if (error) throw new Error(`${error.code}: ${error.message}`);
  return data as NonNullable<T>;
}

/** Vrai si la base refuse, ou si rien n'est touché parce que la ligne est invisible. */
export async function denied(request: PromiseLike<Result<unknown>>): Promise<boolean> {
  const { data, error } = await request;
  return error !== null || data === null || (Array.isArray(data) && data.length === 0);
}
