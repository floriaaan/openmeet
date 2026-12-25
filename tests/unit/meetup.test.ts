import { expect, it } from "vitest";
import { meetupPath, readMeetupEvent, readMeetupGroup } from "@/lib/meetup";

const page = (...cards: unknown[]) =>
  `<html>${cards.map((card) => `<script type="application/ld+json" data-x>${typeof card === "string" ? card : JSON.stringify(card)}</script>`).join("")}</html>`;

it("n'accepte que les pages publiques de Meetup", () => {
  expect(meetupPath("https://www.meetup.com/fr-FR/marcheurs-du-mans/events/301234567/?x=1#y")).toBe("/fr-FR/marcheurs-du-mans/events/301234567/");
  expect(meetupPath("https://meetup.com/marcheurs-du-mans")).toBe("/marcheurs-du-mans");
  for (const address of [
    "http://www.meetup.com/groupe", "https://www.meetup.com.pirate.invalid/groupe", "https://pirate.invalid/www.meetup.com",
    "https://www.meetup.com:8443/groupe", "https://moi:secret@www.meetup.com/groupe", "https://127.0.0.1/groupe", "https://www.meetup.com/",
    "https://www.meetup.com//pirate.invalid/x", "https://www.meetup.com/groupe/../../x/y/z", "file:///etc/passwd", "", "groupe",
  ]) {
    expect(meetupPath(address), address).toBeNull();
  }
});

it("lit un événement, même entouré de fiches abîmées", () => {
  const event = {
    "@type": "SocialEvent", name: " Rando &amp; caf&#233; ", startDate: "2030-05-04T10:00:00+02:00",
    location: { name: "Le port", address: { streetAddress: "1 quai", addressLocality: "Le Mans" }, geo: { latitude: 200, longitude: 0 } },
  };
  expect(readMeetupEvent(page("{cassé", { "@type": "Organization", name: "X" }, [event]))).toEqual({
    name: "Rando & café", description: "", starts_at: "2030-05-04T08:00:00.000Z", ends_at: null,
    location_label: "Le port, 1 quai, Le Mans", latitude: null, longitude: null,
  });
  expect(readMeetupEvent(page({ ...event, startDate: "bientôt" }))).toBeNull();
  expect(readMeetupEvent("<html>")).toBeNull();
});

it("lit un groupe, sans le confondre avec Meetup lui-même", () => {
  expect(readMeetupGroup(page({ "@type": "Organization", name: "Meetup" }, { "@type": "Organization", name: "Marcheurs", description: "x".repeat(6000) }))).toEqual({
    name: "Marcheurs", description: "x".repeat(5000),
  });
  expect(readMeetupGroup(page(null, 3, { "@type": "Organization", name: "Meetup" }))).toBeNull();
});
