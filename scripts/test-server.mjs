// Sert le dernier build sur le port 3000, relié à la base jetable de docker-compose.test.yml.
import { cpSync } from "node:fs";

process.loadEnvFile(".env");
for (const [from, to] of [
  [".next/static", ".next/standalone/.next/static"],
  ["public", ".next/standalone/public"],
])
  cpSync(from, to, { recursive: true });

Object.assign(process.env, {
  NODE_ENV: "production",
  PORT: "3000",
  HOSTNAME: "0.0.0.0",
  SITE_URL: "http://localhost:3000",
  SUPABASE_INTERNAL_URL: "http://127.0.0.1:8001",
  SUPABASE_ANON_KEY: process.env.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SERVICE_ROLE_KEY,
  SMTP_HOST: "mailpit",
});
await import("../.next/standalone/server.js");
