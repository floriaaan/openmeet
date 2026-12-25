import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BarCell } from "@/components/admin/bar-cell";
import { PageShell } from "@/components/page-shell";
import { adminStats } from "@/lib/server/admin";
import { requireAdmin } from "@/lib/server/viewer";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("adminThemes") });

export default async function AdminThemesPage() {
  await requireAdmin();
  const [pages, t, names, { categories }] = await Promise.all([
    getTranslations("pages"), getTranslations("admin"), getTranslations("categories"), adminStats(),
  ]);
  const max = Math.max(...categories.flatMap(({ groups, events }) => [groups, events]));
  return (
    <PageShell title={pages("adminThemes")} intro={t("byCategory")}>
      <table className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b-2 border-line">
            <th scope="col" className="w-36 py-2">{pages("adminThemes")}</th>
            <th scope="col">{t("groups")}</th>
            <th scope="col">{t("eventCount")}</th>
          </tr>
        </thead>
        <tbody>
          {categories.map(({ id, groups, events }) => (
            <tr key={id}>
              <th scope="row" className="font-semibold">{names(id)}</th>
              <BarCell value={groups} max={max} color="bg-group" />
              <BarCell value={events} max={max} color="bg-event" />
            </tr>
          ))}
        </tbody>
      </table>
    </PageShell>
  );
}
