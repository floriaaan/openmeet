import { useTranslations } from "next-intl";
import { PageShell } from "@/components/page-shell";

export default function NewChatPage() {
  const t = useTranslations("pages");
  return <PageShell title={t.rich("newChat", { chat: (chunks) => <span className="text-chat">{chunks}</span> })} />;
}
