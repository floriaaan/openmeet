import { useTranslations } from "next-intl";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Conversation } from "@/lib/server/chat";

export function useConversationName() {
  const t = useTranslations("chat");
  return (conversation: Conversation) => conversation.members.map(({ full_name }) => full_name).join(", ") || t("alone");
}

export function ConversationList({ conversations, viewer, active }: { conversations: Conversation[]; viewer: string; active?: string }) {
  const t = useTranslations("chat");
  const nameOf = useConversationName();
  return (
    <nav aria-label={t("list")} className={cn("min-h-0 flex-col overflow-y-auto lg:flex lg:border-r-2 lg:border-line", active ? "hidden" : "flex")}>
      <div className="p-3">
        <ButtonLink href="/chat/new" tone="chat" className="w-full">
          <Icon name="plus" size={20} />
          {t("new")}
        </ButtonLink>
      </div>
      {conversations.length === 0 && (
        <p className="p-4">
          <span className="block font-bold">{t("empty")}</span>
          {t("emptyText")}
        </p>
      )}
      <ul>
        {conversations.map((conversation) => {
          const name = nameOf(conversation);
          const text = conversation.last_message;
          return (
            <li key={conversation.id} className="border-t-2 border-line">
              <Link
                href={`/chat/${conversation.id}`}
                aria-current={conversation.id === active ? "page" : undefined}
                className="flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-panel aria-[current]:bg-chat-soft aria-[current]:text-chat-ink"
              >
                <Avatar name={name} path={conversation.members[0]?.avatar_path ?? null} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{name}</span>
                  {text && (
                    <span className={cn("block truncate", conversation.is_unread && "font-bold")}>
                      {conversation.last_sender_id === viewer ? t("you", { text }) : text}
                    </span>
                  )}
                </span>
                {conversation.is_unread && conversation.id !== active && (
                  <span className="size-3.5 shrink-0 bg-chat-fill">
                    <span className="sr-only">{t("unread")}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const chatFrame =
  "page-width grid h-[calc(100dvh-9.5rem)] min-h-96 grid-rows-[minmax(0,1fr)] md:h-[calc(100dvh-4.5rem)] lg:grid-cols-[22rem_minmax(0,1fr)]";
