import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { BarCell } from "@/components/admin/bar-cell";
import { PageShell } from "@/components/page-shell";
import { adminStats } from "@/lib/server/admin";
import { requireAdmin } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("admin") });

export default async function AdminPage() {
  await requireAdmin();
  const [pages, t, format, stats] = await Promise.all([
    getTranslations("pages"), getTranslations("admin"), getFormatter(), adminStats(),
  ]);
  const tiles = [
    { label: t("users"), value: stats.users, note: t("recent", { count: stats.users_last_30_days }) },
    { label: t("groups"), value: stats.groups, note: t("privateGroups", { count: stats.private_groups }) },
    { label: t("events"), value: stats.upcoming_events, note: t("participations", { count: stats.participations }) },
    { label: t("reports"), value: stats.open_reports },
    { label: t("newsletter"), value: stats.newsletter },
  ];
  const max = Math.max(...stats.signups_by_week.map(({ count }) => count));
  return (
    <PageShell title={pages("admin")}>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {tiles.map(({ label, value, note }) => (
          <div key={label} className="flex flex-col bg-panel p-5">
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-auto pt-2">
              <span className="block text-5xl leading-none font-extrabold">{format.number(value)}</span>
              {note && <span className="mt-1 block text-muted">{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <h2 className="title-2 mt-12 mb-4">{t("signups")}</h2>
      <table className="w-full max-w-3xl text-left">
        <thead>
          <tr className="border-b-2 border-line">
            <th scope="col" className="w-40 py-2">{t("week")}</th>
            <th scope="col">{t("count")}</th>
          </tr>
        </thead>
        <tbody>
          {stats.signups_by_week.map(({ week, count }) => (
            <tr key={week}>
              <th scope="row" className="font-normal">{format.dateTime(new Date(week), { day: "numeric", month: "short" })}</th>
              <BarCell value={count} max={max} color="bg-ink" />
            </tr>
          ))}
        </tbody>
      </table>
    </PageShell>
  );
}
