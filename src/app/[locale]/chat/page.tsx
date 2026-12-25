import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { chatFrame, ConversationList } from "@/components/chat/conversation-list";
import { LiveRefresh } from "@/components/chat/live-refresh";
import { myConversations } from "@/lib/server/chat";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("chat") });

export default async function ChatPage() {
  const viewer = await requireViewer();
  const [pages, t, conversations] = await Promise.all([getTranslations("pages"), getTranslations("chat"), myConversations()]);
  return (
    <div className={chatFrame}>
      <h1 className="sr-only">{pages("chat")}</h1>
      <ConversationList conversations={conversations} viewer={viewer.id} />
      <div className="hidden items-center justify-center bg-chat-fill p-10 text-chat-ink lg:flex">
        <p className="title-1 max-w-xl">{t("choose")}</p>
      </div>
      <LiveRefresh viewer={viewer.id} />
    </div>
  );
}
