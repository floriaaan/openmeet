"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { deleteMessage, markConversationRead, sendMessage } from "@/app/actions/chat";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { listen } from "@/lib/realtime";
import type { Message } from "@/lib/server/chat";

type Labels = Record<"message" | "send" | "older" | "delete" | "deleted" | "left" | "offline" | "report", string>;
type Props = {
  viewer: string;
  conversation: string;
  initial: Message[];
  pageSize: number;
  names: Record<string, string>;
  labels: Labels;
  locale: string;
  /** Plus personne d'autre dans la discussion : ce texte remplace le champ de saisie. */
  closed?: string;
};

const merge = (current: Message[], incoming: Message[]) =>
  [...new Map([...current, ...incoming].map((message) => [message.id, message])).values()].sort((a, b) => a.id - b.id);

export function ChatRoom({ viewer, conversation, initial, pageSize, names, labels, locale, closed }: Props) {
  const [messages, setMessages] = useState(initial);
  const [hasOlder, setHasOlder] = useState(initial.length === pageSize);
  const [online, setOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const lastId = messages.at(-1)?.id ?? 0;
  // Dernier message reçu sans trou. Un message envoyé pendant une coupure ne l'avance pas : il cacherait les manqués.
  const caughtUp = useRef(lastId);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
    if (!document.hidden) void markConversationRead(conversation);
  }, [lastId, conversation]);

  useEffect(() => {
    let live = false;
    let turn = 0;
    const load = async () => {
      const mine = ++turn;
      let after = caughtUp.current;
      let missed: Message[];
      do {
        const response = await fetch(`/api/chat/${conversation}/messages${after ? `?after=${after}` : ""}`);
        if (!response.ok) return;
        missed = await response.json();
        const page = missed;
        // Une autre coupure a eu lieu entre-temps : le rattrapage suivant repart du même point.
        if (mine !== turn) return;
        setMessages((current) => merge(current, page));
        const first = after === 0;
        after = missed.at(-1)?.id ?? after;
        caughtUp.current = Math.max(caughtUp.current, after);
        if (first) break;
      } while (missed.length === pageSize);
      live = true;
    };
    return listen(
      viewer,
      { table: "messages", filter: `conversation_id=eq.${conversation}` },
      {
        insert: (row) => {
          const message = row as Message;
          if (live) caughtUp.current = Math.max(caughtUp.current, message.id);
          setMessages((current) => merge(current, [message]));
        },
        remove: (id) => setMessages((current) => current.filter((message) => message.id !== id)),
        ready: (ready) => {
          setOnline(ready);
          live = false;
          if (!ready) turn++;
          // Rattrape ce qui est arrivé pendant la connexion ou une coupure.
          if (ready) void load();
        },
      },
    );
  }, [viewer, conversation, pageSize]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = field.current?.value ?? "";
    if (!text.trim() || sending) return;
    setSending(true);
    const result = await sendMessage(conversation, text).catch(() => ({ error: labels.offline, message: undefined }));
    setSending(false);
    setError(result.error);
    if (result.message) {
      const sent = result.message;
      setMessages((current) => merge(current, [sent]));
      if (field.current) field.current.value = "";
    }
    field.current?.focus();
  };

  const older = async () => {
    const response = await fetch(`/api/chat/${conversation}/messages?before=${messages[0]?.id}`);
    if (!response.ok) return;
    const page: Message[] = await response.json();
    setHasOlder(page.length === pageSize);
    setMessages((current) => merge(current, page));
  };

  const remove = async (id: number) => {
    const result = await deleteMessage(id);
    setError(result.error);
    if (!result.error) setMessages((current) => current.filter((message) => message.id !== id));
  };

  const time = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <div ref={list} tabIndex={0} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
        {hasOlder && <Button tone="outline" className="mx-auto" onClick={older}>{labels.older}</Button>}
        {messages.map((message, index) => {
          const mine = message.sender_id === viewer;
          const sameAuthor = messages[index - 1]?.sender_id === message.sender_id;
          return (
            <div key={message.id} className={cn("flex max-w-[85%] flex-col", mine ? "items-end self-end" : "items-start self-start", !sameAuthor && "mt-3")}>
              {!mine && !sameAuthor && (
                <p className="mb-1 font-bold">{message.sender_id ? (names[message.sender_id] ?? labels.left) : labels.deleted}</p>
              )}
              <p className={cn("px-4 py-2.5 wrap-anywhere whitespace-pre-wrap", mine ? "bg-chat-fill text-chat-ink" : "bg-panel")}>{message.content}</p>
              <p className="mt-0.5 flex items-center gap-3 text-sm text-muted">
                {/* L'heure dépend du fuseau de l'appareil : le serveur ne la connaît pas. */}
                <time dateTime={message.created_at} suppressHydrationWarning>{time.format(new Date(message.created_at))}</time>
                {mine && (
                  <button type="button" onClick={() => remove(message.id)} className="min-h-6 underline underline-offset-2">
                    {labels.delete}
                  </button>
                )}
                {!mine && message.sender_id && (
                  <Link href={`/chat/${conversation}/report/${message.id}`} prefetch={false} className="min-h-6 underline underline-offset-2">
                    {labels.report}
                  </Link>
                )}
              </p>
            </div>
          );
        })}
      </div>
      {closed ? <p className="border-t-2 border-line p-4 font-semibold">{closed}</p> : (
      <form onSubmit={send} className="flex flex-wrap items-end gap-2 border-t-2 border-line p-3" data-online={online}>
        {online === false && <p role="status" className="basis-full font-semibold">{labels.offline}</p>}
        {error && <p role="alert" className="basis-full font-semibold text-danger">{error}</p>}
        <label htmlFor="message" className="sr-only">{labels.message}</label>
        <textarea
          ref={field}
          id="message"
          rows={2}
          maxLength={4000}
          placeholder={labels.message}
          className="min-h-12 min-w-0 flex-1 resize-none border-2 border-field bg-page px-3.5 py-2.5 text-lg placeholder:text-muted"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) void send(event);
          }}
        />
        <Button type="submit" tone="chat" disabled={sending}>{labels.send}</Button>
      </form>
      )}
    </>
  );
}
