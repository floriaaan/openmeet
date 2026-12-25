// Crée le fichier .env avec des secrets aléatoires. Refuse d'écraser un fichier existant.
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.error("Le fichier .env existe déjà : il n'est pas modifié.");
  process.exit(1);
}

const secret = (bytes) => randomBytes(bytes).toString("hex");
const jwtSecret = secret(32);

function sign(role) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ role, iss: "openmeet", iat: now, exp: now + 10 * 365 * 86400 })}`;
  return `${body}.${createHmac("sha256", jwtSecret).update(body).digest("base64url")}`;
}

const values = {
  POSTGRES_PASSWORD: secret(24),
  JWT_SECRET: jwtSecret,
  ANON_KEY: sign("anon"),
  SERVICE_ROLE_KEY: sign("service_role"),
  REALTIME_ENC_KEY: secret(8),
  SECRET_KEY_BASE: secret(32),
  MEILI_MASTER_KEY: secret(24),
  LIVEKIT_API_KEY: `openmeet${secret(4)}`,
  LIVEKIT_API_SECRET: secret(32),
  APP_SECRET: secret(32),
};

const content = readFileSync(".env.example", "utf8").replace(/^([A-Z_]+)=$/gm, (line, name) =>
  name in values ? `${name}=${values[name]}` : line,
);
writeFileSync(".env", content, { mode: 0o600 });
console.log("Fichier .env créé. Renseigne SITE_URL avant de démarrer.");
