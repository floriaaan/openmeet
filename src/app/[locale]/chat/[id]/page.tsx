import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { leaveConversation } from "@/app/actions/chat";
import { ChatRoom } from "@/components/chat/chat-room";
import { chatFrame, ConversationList } from "@/components/chat/conversation-list";
import { LiveRefresh } from "@/components/chat/live-refresh";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { listMessages, myConversations, PAGE_SIZE } from "@/lib/server/chat";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("chat") });

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const [viewer, { id }] = [await requireViewer(), await params];
  const conversations = await myConversations();
  const conversation = conversations.find((item) => item.id === id);
  if (!conversation) notFound();
  const [t, report, messages, locale] = await Promise.all([getTranslations("chat"), getTranslations("report"), listMessages(id), getLocale()]);
  const title = conversation.members.map(({ full_name }) => full_name).join(", ") || t("alone");
  return (
    <div className={chatFrame}>
      <ConversationList conversations={conversations} viewer={viewer.id} active={id} />
      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="flex items-center gap-3 border-b-2 border-line px-1 py-2 lg:px-4">
          <Link href="/chat" className="inline-flex size-12 shrink-0 items-center justify-center hover:bg-panel lg:hidden">
            <Icon name="back" />
            <span className="sr-only">{t("back")}</span>
          </Link>
          <h1 className="title-3 min-w-0 flex-1 truncate">{title}</h1>
          <ConfirmDelete
            action={leaveConversation.bind(null, id)}
            title={t("leave")}
            text={t("leaveText")}
            confirm={t("leave")}
            trigger={
              <>
                <Icon name="close" size={20} />
                <span className="max-sm:sr-only">{t("leave")}</span>
              </>
            }
          />
        </div>
        <ChatRoom
          key={id}
          viewer={viewer.id}
          conversation={id}
          initial={messages}
          pageSize={PAGE_SIZE}
          locale={locale}
          closed={conversation.members.length === 0 ? t("aloneText") : undefined}
          names={Object.fromEntries(conversation.members.map((person) => [person.id, person.full_name]))}
          labels={{
            message: t("message"), send: t("send"), older: t("older"), delete: t("delete"), deleted: t("deleted"), left: t("left"), offline: t("offline"),
            report: report("open"),
          }}
        />
      </section>
      <LiveRefresh viewer={viewer.id} />
    </div>
  );
}
