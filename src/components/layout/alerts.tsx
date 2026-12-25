import { listAlerts } from "@/lib/server/alerts";
import { cn } from "@/lib/cn";

export async function Alerts() {
  const alerts = await listAlerts();
  return alerts.map(({ id, title, body, level }) => (
    <div key={id} className={cn("py-3", level === "warning" ? "bg-chat-fill text-chat-ink" : "bg-panel")}>
      <p className="page-width">
        <strong>{title}</strong> {body}
      </p>
    </div>
  ));
}
