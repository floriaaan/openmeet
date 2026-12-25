import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { deleteUser, openReport, resolveReport } from "@/app/actions/admin";
import { PageShell } from "@/components/page-shell";
import { ActionForm } from "@/components/ui/action-form";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { REPORT_REASONS } from "@/lib/schemas";
import { adminLog, adminReports } from "@/lib/server/admin";
import { env } from "@/lib/server/env";
import { addressesAreVerified } from "@/lib/server/providers";
import { requireAdmin } from "@/lib/server/viewer";

type Reason = (typeof REPORT_REASONS)[number];
type Action = "open" | "resolve" | "update" | "delete" | "insert" | "add" | "remove";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTranslations("pages"))("adminSecurity") });

export default async function AdminSecurityPage() {
  await requireAdmin();
  const [pages, t, reasons, chat, format, reports, log, verified] = await Promise.all([
    getTranslations("pages"), getTranslations("admin"), getTranslations("report"), getTranslations("chat"), getFormatter(),
    adminReports(), adminLog(), addressesAreVerified(),
  ]);
  const checks = [
    { label: t("checkHttps"), ok: env().SITE_URL.startsWith("https:") },
    { label: t("checkConfirm"), ok: verified },
    { label: t("checkSmtp"), ok: Boolean(env().SMTP_HOST) },
  ];
  const day = (date: string) => format.dateTime(new Date(date), { dateStyle: "medium", timeStyle: "short" });
  return (
    <PageShell title={pages("adminSecurity")}>
      <section>
        <h2 className="title-2 mb-4">{t("reportsTitle")}</h2>
        {reports.length === 0 && <p>{t("noReports")}</p>}
        <ul className="flex flex-col gap-4">
          {reports.map((report) => (
            <li key={report.id} className={cn("border-2 p-5", report.resolved_at ? "border-line" : "border-ink")}>
              <p className="flex flex-wrap items-baseline gap-x-4">
                <strong className="text-xl">{reasons(report.reason as Reason)}</strong>
                <span className="text-muted">
                  {t("reportedBy", { name: report.reporter_name ?? chat("deleted") })}, {day(report.created_at)}
                </span>
                {report.resolved_at && <span className="font-bold text-group">{t("resolved")}</span>}
              </p>
              {report.target_name && (
                <p className="mt-2 font-semibold">{report.is_private ? t("privateName", { name: report.target_name }) : report.target_name}</p>
              )}
              {report.person_id && (
                <p className="mt-2">
                  <Link href={`/profile/${report.person_id}`} className="font-semibold underline underline-offset-4">{report.person_name}</Link>
                </p>
              )}
              {report.message_excerpt && (
                <blockquote className="mt-2 bg-panel p-3 whitespace-pre-wrap">
                  <span className="block text-muted">{t("message")}</span>
                  {report.message_excerpt}
                </blockquote>
              )}
              {report.details && <p className="mt-2 whitespace-pre-line">{report.details}</p>}
              <div className="mt-4 flex flex-wrap gap-3">
                {report.target_slug &&
                  (report.is_private ? (
                    <ActionForm action={openReport.bind(null, report.id)}>
                      <SubmitButton tone="outline">{t("openPrivate")}</SubmitButton>
                    </ActionForm>
                  ) : (
                    <ButtonLink href={`/${report.kind}/${report.target_slug}`} tone="outline">{t("open")}</ButtonLink>
                  ))}
                {!report.resolved_at && (
                  <ActionForm action={resolveReport.bind(null, report.id)}>
                    <SubmitButton>{t("resolve")}</SubmitButton>
                  </ActionForm>
                )}
                {report.person_id && (
                  <ConfirmDelete
                    action={deleteUser.bind(null, report.person_id)}
                    title={t("deleteUser")}
                    text={t("deleteUserText", { name: report.person_name ?? "" })}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-12">
        <h2 className="title-2 mb-4">{t("checks")}</h2>
        <ul>
          {checks.map(({ label, ok }) => (
            <li key={label} className="flex justify-between gap-4 border-t-2 border-line py-3">
              {label}
              <strong className={ok ? "text-group" : "text-danger"}>{t(ok ? "yes" : "no")}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-12">
        <h2 className="title-2 mb-2">{t("log")}</h2>
        <p className="mb-4">{t("logText")}</p>
        {log.length === 0 && <p>{t("logEmpty")}</p>}
        <ul>
          {log.map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-x-4 border-t-2 border-line py-3">
              <span>
                <strong>{row.actor ?? chat("deleted")}</strong> {t(`action_${row.action as Action}`, { table: row.target_table })}
              </span>
              <time dateTime={row.created_at} className="text-muted">{day(row.created_at)}</time>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
