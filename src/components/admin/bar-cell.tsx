import { cn } from "@/lib/cn";

/** Case de tableau : une barre proportionnelle, et toujours sa valeur écrite. */
export function BarCell({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <td className="py-1.5 pr-4">
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className={cn("block h-4", color)} style={{ width: `${max > 0 ? (value / max) * 75 : 0}%` }} />
        <span className="tabular-nums">{value}</span>
      </span>
    </td>
  );
}
