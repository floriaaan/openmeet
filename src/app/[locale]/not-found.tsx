import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <PageShell title={useTranslations("pages")("notFound")} intro={t("text")}>
      <ButtonLink href="/">{t("back")}</ButtonLink>
    </PageShell>
  );
}
