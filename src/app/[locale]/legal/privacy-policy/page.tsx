import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getLocale, getTranslations } from "next-intl/server";
import Markdown from "react-markdown";
import { PageShell } from "@/components/page-shell";
import { Prose } from "@/components/prose";
import { env } from "@/lib/server/env";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("privacy") });

export default async function PrivacyPage() {
  const [t, locale] = await Promise.all([getTranslations("pages"), getLocale()]);
  const text = await readFile(path.join(process.cwd(), "src/content", `privacy.${locale}.md`), "utf8");
  return (
    <PageShell narrow title={t("privacy")}>
      <Prose>
        <Markdown>{text.replaceAll("{contact}", env().CONTACT_EMAIL)}</Markdown>
      </Prose>
    </PageShell>
  );
}
