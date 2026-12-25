import { Avatar } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";

type Person = { id: string; full_name: string; avatar_path: string | null };

export function PersonLink({ person, note }: { person: Person; note?: string }) {
  return (
    <Link href={`/profile/${person.id}`} className="flex min-h-12 items-center gap-3 font-semibold hover:underline">
      <Avatar name={person.full_name} path={person.avatar_path} />
      <span className="min-w-0">
        <span className="block truncate">{person.full_name}</span>
        {note && <span className="block font-normal text-muted">{note}</span>}
      </span>
    </Link>
  );
}

export function PeopleList({ people }: { people: (Person & { note?: string })[] }) {
  return (
    <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {people.map(({ note, ...person }) => (
        <li key={person.id} className="min-w-0">
          <PersonLink person={person} note={note} />
        </li>
      ))}
    </ul>
  );
}
