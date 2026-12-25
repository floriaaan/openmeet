import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function AdminSettingsPage() {
  const t = useTranslations("pages");
  return <PageShell title={t("adminSettings")} />;
}
