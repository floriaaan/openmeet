import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function VerifyEmailPage() {
  const t = useTranslations("pages");
  return <PageShell title={t("verifyEmail")} />;
}
