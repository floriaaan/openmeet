import { expect, it } from "vitest";
import { addDays, dayKey, fromLocalInput, isDayKey, isTimeZone, mondayOf, toLocalInput } from "@/lib/dates";

it("convertit une heure locale en instant, été comme hiver", () => {
  expect(fromLocalInput("2026-01-09T08:30", "Europe/Paris")?.toISOString()).toBe("2026-01-09T07:30:00.000Z");
  expect(fromLocalInput("2026-07-09T08:30", "Europe/Paris")?.toISOString()).toBe("2026-07-09T06:30:00.000Z");
  expect(fromLocalInput("2026-03-29T03:30", "Europe/Paris")?.toISOString()).toBe("2026-03-29T01:30:00.000Z");
  expect(fromLocalInput("2026-01-09T08:30", "Asia/Kolkata")?.toISOString()).toBe("2026-01-09T03:00:00.000Z");
  expect(fromLocalInput("demain", "Europe/Paris")).toBeNull();
});

it("retrouve l'heure locale de départ", () => {
  for (const zone of ["UTC", "America/New_York", "Pacific/Auckland"]) {
    expect(toLocalInput(fromLocalInput("2026-10-25T09:15", zone)!, zone)).toBe("2026-10-25T09:15");
  }
});

it("range un événement au bon jour selon son fuseau", () => {
  expect(dayKey("2026-01-09T23:30:00Z", "Europe/Paris")).toBe("2026-01-10");
  expect(dayKey("2026-01-09T23:30:00Z", "America/New_York")).toBe("2026-01-09");
});

it("calcule les semaines du lundi au dimanche", () => {
  expect(mondayOf("2026-01-11")).toBe("2026-01-05");
  expect(mondayOf("2026-01-12")).toBe("2026-01-12");
  expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
});

it("reconnaît les saisies impossibles", () => {
  expect(isDayKey("2026-13-01")).toBe(false);
  expect(isDayKey("2026-01-01")).toBe(true);
  expect(isDayKey(["2026-01-01"])).toBe(false);
  expect(isTimeZone("Europe/Paris")).toBe(true);
  expect(isTimeZone("Lune/Cratère")).toBe(false);
});
