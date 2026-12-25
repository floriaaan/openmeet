import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function AdminSecurityPage() {
  const t = useTranslations("pages");
  return <PageShell title={t("adminSecurity")} />;
}
