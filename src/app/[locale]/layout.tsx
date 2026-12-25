import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { routing } from "@/i18n/routing";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "OpenMeet", template: "%s - OpenMeet" },
  applicationName: "OpenMeet",
  manifest: "/manifest.json",
  icons: { icon: "/logo.svg", apple: "/icons/apple-icon-180.png" },
};

export const viewport: Viewport = { themeColor: "#000000" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
