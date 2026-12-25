const DAY = 86_400_000;

export const isTimeZone = (zone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

/** Date et heure affichées dans un fuseau, au format des champs HTML : 2026-01-09T08:30. */
export function toLocalInput(date: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** L'inverse : l'instant exact désigné par une heure locale. Null si la saisie n'est pas une date. */
export function fromLocalInput(local: string, timeZone: string): Date | null {
  const wanted = Date.parse(`${local}Z`);
  if (Number.isNaN(wanted)) return null;
  let instant = wanted;
  // Deux passes suffisent, y compris autour des changements d'heure.
  for (let pass = 0; pass < 2; pass++) {
    instant += wanted - Date.parse(`${toLocalInput(new Date(instant), timeZone)}Z`);
  }
  return new Date(instant);
}

export const dayKey = (date: Date | string, timeZone: string) => toLocalInput(new Date(date), timeZone).slice(0, 10);

export const isDayKey = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

export const addDays = (day: string, count: number) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

export function mondayOf(day: string): string {
  const weekday = new Date(day).getUTCDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}
