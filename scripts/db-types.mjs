// Régénère src/lib/database.types.ts depuis la base jetable (service « meta » du projet openmeet-test).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const url = "http://127.0.0.1:8080/generators/typescript?included_schemas=public";
const types = execFileSync("docker", [
  "exec", "openmeet-test-meta-1", "node", "-e",
  `fetch("${url}").then(r => r.text()).then(t => process.stdout.write(t))`,
], { encoding: "utf8", maxBuffer: 1e7 });
if (!types.includes("export type Database")) throw new Error(types.slice(0, 500));
writeFileSync("src/lib/database.types.ts", types);
