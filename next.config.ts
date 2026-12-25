import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: { "/*": ["./posts/**/*", "./src/content/**/*"] },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
