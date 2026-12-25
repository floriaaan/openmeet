import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function AdminPage() {
  const t = useTranslations("pages");
  return <PageShell title={t("admin")} />;
}
