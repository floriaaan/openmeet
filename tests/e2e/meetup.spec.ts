import { createGroup, expect, expectAccessible, test } from "./fixtures";

test("reprendre un groupe et un événement depuis Meetup, avec relecture avant publication", async ({ page, signedUp }) => {
  // Un visiteur ne fait lire aucune page au serveur.
  await page.goto("/event/create?meetup=https://www.meetup.com/marcheurs/events/301234567/");
  await expect(page.getByText("The form is filled in.")).toHaveCount(0);

  const me = await signedUp("Lou");
  await me.goto("/group/create");
  await me.getByLabel("Meetup page of the group").fill("https://www.meetup.com/marcheurs/");
  await me.getByRole("button", { name: "Fill in the form" }).click();
  await expect(me.getByText("The form is filled in.")).toBeVisible();
  await expect(me.getByLabel("Group name")).toHaveValue("Marcheurs du dimanche");
  await expectAccessible(me);
  await createGroup(me, `Balades ${Math.random().toString(36).slice(2, 8)}`);

  await me.goto("/event/create");
  const address = me.getByLabel("Meetup page of the event");
  await address.fill("https://pirate.invalid/marcheurs/events/301234567/");
  await me.getByRole("button", { name: "Fill in the form" }).click();
  await expect(me.getByText("This is not a public meetup.com address.")).toBeVisible();
  // Meetup renvoie vers une adresse interne : le serveur ne la suit pas.
  await address.fill("https://www.meetup.com/piege");
  await me.getByRole("button", { name: "Fill in the form" }).click();
  await expect(me.getByText("Meetup did not answer.")).toBeVisible();
  await address.fill("https://www.meetup.com/marcheurs/events/301234567/");
  await me.getByRole("button", { name: "Fill in the form" }).click();
  await expect(me.getByLabel("Event name")).toHaveValue("Rando & pique-nique");
  await expect(me.getByLabel("Starts")).toHaveValue("2030-05-04T10:00");
  await expect(me.getByRole("textbox", { name: "Address", exact: true })).toHaveValue("Le port, Le Mans, FR");
  await me.getByRole("button", { name: "Propose an event" }).click();
  await expect(me.getByRole("heading", { level: 1 })).toHaveText("Rando & pique-nique");
});
