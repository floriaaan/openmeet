import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  { ignores: ["src/lib/database.types.ts", ".next/**", "node_modules/**", "coverage/**", "mise-a-niveau/**", "next-env.d.ts", "public/**"] },
  ...coreWebVitals,
  ...typescript,
  // Playwright appelle « use » une fonction qui n'a rien à voir avec React.
  { files: ["tests/**"], rules: { "react-hooks/rules-of-hooks": "off" } },
];

export default config;
