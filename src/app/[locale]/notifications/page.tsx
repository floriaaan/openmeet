import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { markAllRead, openNotification } from "@/app/actions/chat";
import { LiveRefresh } from "@/components/chat/live-refresh";
import { PageShell } from "@/components/page-shell";
import { ActionForm } from "@/components/ui/action-form";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { myNotifications, type Notification } from "@/lib/server/chat";
import { requireViewer } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("notifications") });

function linkOf({ kind, group, event, conversation_id }: Notification): string {
  if (kind === "message") return `/chat/${conversation_id}`;
  if (kind === "group_request") return `/group/${group?.slug}/settings`;
  return event ? `/event/${event.slug}` : `/group/${group?.slug}`;
}

type Kind = "event_participation" | "message" | "group_request" | "group_accepted";

export default async function NotificationsPage() {
  const viewer = await requireViewer();
  const [pages, t, format, notifications] = await Promise.all([
    getTranslations("pages"), getTranslations("notifications"), getFormatter(), myNotifications(),
  ]);
  const now = new Date();
  // Un groupe devenu invisible n'a plus de nom à montrer ni de page à ouvrir.
  const shown = notifications.filter(({ kind, group, event }) => kind === "message" || group || event);
  return (
    <PageShell narrow title={pages("notifications")}>
      {shown.length === 0 && <EmptyState title={t("none")} text={t("noneText")} />}
      {notifications.some(({ read_at }) => !read_at) && (
        <ActionForm action={markAllRead} className="mb-5">
          <SubmitButton tone="outline">{t("readAll")}</SubmitButton>
        </ActionForm>
      )}
      <ul>
        {shown.map((notification) => (
          <li key={notification.id} className="border-t-2 border-line">
            <form action={openNotification.bind(null, notification.id, linkOf(notification))}>
              <button
                type="submit"
                className={cn(
                  "flex min-h-18 w-full items-center gap-4 px-3 py-3 text-left hover:opacity-85",
                  !notification.read_at && "bg-chat-soft text-chat-ink",
                )}
              >
                <Avatar name={notification.actor?.full_name ?? "?"} path={notification.actor?.avatar_path ?? null} size={44} />
                <span>
                  {!notification.read_at && <span className="sr-only">{t("unread")}</span>}{" "}
                  {t.rich(notification.kind as Kind, {
                    actor: notification.actor?.full_name ?? "",
                    target: notification.event?.name ?? notification.group?.name ?? "",
                    b: (chunks) => <strong>{chunks}</strong>,
                  })}
                  <time dateTime={notification.created_at} className="block">
                    {format.relativeTime(new Date(notification.created_at), now)}
                  </time>
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
      <LiveRefresh viewer={viewer.id} />
    </PageShell>
  );
}
