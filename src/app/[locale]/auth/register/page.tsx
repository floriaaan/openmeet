import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function RegisterPage() {
  const t = useTranslations("pages");
  return <PageShell title={t("register")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- fichier vectoriel déjà optimal */}
      <img src="/logo.svg" alt="OpenMeet" width={48} height={48} />
    </PageShell>;
}
