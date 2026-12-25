import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Une image de 5 Mo et une pièce jointe de 4 Mo dans le même envoi.
  // Styles placés dans la page : un aller-retour de moins avant le premier affichage.
  experimental: { serverActions: { bodySizeLimit: "10mb" }, inlineCss: true },
  // La règle « Content-Security-Policy » change à chaque page : elle est ajoutée par src/proxy.ts.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(self), display-capture=(self), geolocation=(self)" },
      ],
    },
    // Toujours relu : une nouvelle version du site ne doit pas attendre.
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
  ],
  outputFileTracingIncludes: { "/*": ["./posts/**/*", "./src/content/**/*"] },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
