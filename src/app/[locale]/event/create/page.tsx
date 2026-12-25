import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function CreateEventPage() {
  const t = useTranslations("pages");
  return <PageShell title={t.rich("createEvent", { event: (chunks) => <span className="text-event">{chunks}</span> })} />;
}
