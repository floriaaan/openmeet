import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Alerts } from "@/components/layout/alerts";
import { Footer } from "@/components/layout/footer";
import { Header, TabBar } from "@/components/layout/header";
import { OfflineSupport } from "@/components/layout/offline-support";
import { routing } from "@/i18n/routing";
import { SPLASH_IMAGES } from "@/lib/splash";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "../globals.css";

const bricolage = localFont({
  src: "../../fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "footer" });
  return {
    title: { default: "OpenMeet", template: "%s - OpenMeet" },
    description: t("pitch"),
    applicationName: "OpenMeet",
    manifest: "/manifest.json",
    appleWebApp: { capable: true, title: "OpenMeet", startupImage: SPLASH_IMAGES },
    icons: { icon: "/logo.svg", apple: "/icons/apple-icon-180.png" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111318" },
  ],
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  const t = await getTranslations("nav");
  return (
    <html lang={locale} data-theme={theme} className={bricolage.variable}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-4 focus:font-bold">
          {t("skip")}
        </a>
        <NextIntlClientProvider messages={null}>
          <Alerts />
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 pb-16 outline-none">
            {children}
          </main>
          <Footer theme={theme} />
          <TabBar />
        </NextIntlClientProvider>
        <OfflineSupport />
      </body>
    </html>
  );
}
