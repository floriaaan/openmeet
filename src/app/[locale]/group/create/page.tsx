import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function CreateGroupPage() {
  const t = useTranslations("pages");
  return <PageShell title={t.rich("createGroup", { group: (chunks) => <span className="text-group">{chunks}</span> })} />;
}
