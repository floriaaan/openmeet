import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/categories";
import { cn } from "@/lib/cn";
import type { GroupCard } from "@/lib/server/queries";

const TONES = [
  "bg-group-fill text-white",
  "bg-group-soft text-group-ink",
  "bg-group-deep text-white",
  "bg-group-mid text-group-ink",
];

export async function GroupTile({ group, index }: { group: GroupCard; index: number }) {
  const [t, categories] = await Promise.all([getTranslations("group"), getTranslations("categories")]);
  return (
    <Link
      href={`/group/${group.slug}`}
      className={cn("flex h-full min-h-56 flex-col gap-2 p-6 hover:opacity-90", TONES[index % TONES.length])}
    >
      <span className="flex items-center gap-2 font-semibold">
        {categories(group.category_id as Category)}
        {group.is_private && <Icon name="lock" size={18} />}
      </span>
      <span className="text-[1.7rem] leading-[1.08] font-extrabold text-balance">{group.name}</span>
      <span className="line-clamp-3">{group.description}</span>
      <span className="mt-auto pt-3 font-semibold">
        {t("members", { count: group.member_count })}
        {group.location_label && <span className="line-clamp-1 font-normal">{group.location_label}</span>}
      </span>
    </Link>
  );
}

export function GroupGrid({ groups }: { groups: GroupCard[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {groups.map((group, index) => (
        <li key={group.id}>
          <GroupTile group={group} index={index} />
        </li>
      ))}
    </ul>
  );
}
