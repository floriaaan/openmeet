"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { TextField } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import type { Contact } from "@/lib/server/chat";

type Labels = { to: string; hint: string; none: string; remove: string };

/** Choix des destinataires parmi les personnes des groupes communs. */
export function ContactPicker({ initial, labels }: { initial: Contact[]; labels: Labels }) {
  const [chosen, setChosen] = useState(initial);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<Contact[] | null>(null);
  const query = search.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const response = await fetch(`/api/contacts?${new URLSearchParams({ q: query })}`, { signal: controller.signal }).catch(() => null);
      if (response?.ok) setFound(await response.json());
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const shown = query.length < 2 ? null : found?.filter(({ id }) => !chosen.some((person) => person.id === id));
  return (
    <div className="flex flex-col gap-3">
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chosen.map((person) => (
            <li key={person.id}>
              <input type="hidden" name="members" value={person.id} />
              <button
                type="button"
                onClick={() => setChosen(chosen.filter(({ id }) => id !== person.id))}
                className="flex min-h-11 items-center gap-2 bg-chat-fill px-3 font-bold text-chat-ink hover:opacity-85"
              >
                <span className="sr-only">{labels.remove.replace("#", person.full_name)}</span>
                <span aria-hidden="true">{person.full_name}</span>
                <Icon name="close" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TextField
        label={labels.to}
        hint={labels.hint}
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      />
      <div role="status">{shown?.length === 0 && labels.none}</div>
      {shown && shown.length > 0 && (
        <ul className="border-2 border-line">
          {shown.map((person) => (
            <li key={person.id} className="border-line not-first:border-t-2">
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left font-semibold hover:bg-panel"
                onClick={() => {
                  setChosen([...chosen, person]);
                  setSearch("");
                }}
              >
                <Avatar name={person.full_name} path={person.avatar_path} />
                {person.full_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
