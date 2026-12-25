import { createEvent, createGroup, expect, expectAccessible, test } from "./fixtures";

test("deux personnes d'un même groupe se parlent en direct", async ({ signedUp }) => {
  const suffix = Math.random().toString(36).slice(2, 8);
  const [olga, marc, zoe] = await Promise.all([signedUp(`Olga ${suffix}`), signedUp(`Marc ${suffix}`), signedUp(`Zoé ${suffix}`)]);
  const group = await createGroup(olga, `Bavards ${suffix}`);
  await marc.goto(group);
  await marc.getByRole("button", { name: "Join the group" }).click();
  await expect(marc.getByText("2 members")).toBeVisible();

  // Sans groupe commun, personne n'apparaît.
  await zoe.goto("/chat/new");
  await zoe.getByLabel("To").fill(suffix);
  await expect(zoe.getByText("Nobody in your groups has this name.")).toBeVisible();

  await marc.goto("/chat");
  await olga.goto("/chat/new");
  await olga.getByLabel("To").fill(`marc ${suffix}`);
  await olga.getByRole("button", { name: `Marc ${suffix}` }).click();
  await olga.getByLabel("Your message").fill("Salut Marc !");
  await olga.getByRole("button", { name: "Start the chat" }).click();
  await expect(olga.getByRole("log")).toContainText("Salut Marc !");

  // La liste de Marc se met à jour sans recharger la page.
  await marc.getByRole("link", { name: "Salut Marc !" }).click();
  await expect(marc.getByRole("log")).toContainText("Salut Marc !");
  await expect(marc.locator("[data-online=true]")).toBeVisible();
  await expect(olga.locator("[data-online=true]")).toBeVisible();
  await expectAccessible(marc);

  await marc.getByLabel("Your message").fill("Salut Olga, <b>ça va</b> ?");
  await marc.getByLabel("Your message").press("Enter");
  await expect(olga.getByRole("log")).toContainText("Salut Olga, <b>ça va</b> ?");
  await olga.getByLabel("Your message").fill("Oui !");
  await olga.getByRole("button", { name: "Send" }).click();
  await expect(marc.getByRole("log")).toContainText("Oui !");
  await olga.getByRole("button", { name: "Delete my message" }).last().click();
  await expect(marc.getByRole("log")).not.toContainText("Oui !");

  // Seul le message signalé sera lisible par un admin.
  await marc.getByRole("link", { name: "Report" }).first().click();
  await expect(marc.getByText("Salut Marc !")).toBeVisible();
  await marc.getByRole("button", { name: "Send the report" }).click();
  await expect(marc.getByText("An administrator will look at it.")).toBeVisible();

  // Une personne extérieure ne peut pas ouvrir la discussion, même avec son adresse.
  const url = new URL(olga.url()).pathname;
  expect((await zoe.goto(url))?.status()).toBe(404);
  expect(await (await zoe.request.get(`/api${url}/messages`)).json()).toEqual([]);

  // Écrire à nouveau à la même personne rouvre la même discussion.
  await marc.goto("/chat/new");
  await marc.getByLabel("To").fill(`olga ${suffix}`);
  await marc.getByRole("button", { name: `Olga ${suffix}` }).click();
  await marc.getByLabel("Your message").fill("Encore moi");
  await marc.getByRole("button", { name: "Start the chat" }).click();
  await expect(marc).toHaveURL(url);

  await marc.getByRole("button", { name: "Leave the chat" }).click();
  await marc.getByRole("dialog").getByRole("button", { name: "Leave the chat" }).click();
  await expect(marc).toHaveURL("/chat");
  expect((await marc.goto(url))?.status()).toBe(404);
});

test("participer à un événement prévient l'organisateur", async ({ signedUp }) => {
  const [olga, paul] = await Promise.all([signedUp("Olga Organise"), signedUp("Paul Participe")]);
  const suffix = Math.random().toString(36).slice(2, 8);
  const event = await createEvent(olga, await createGroup(olga, `Cuisine ${suffix}`), `Soupe ${suffix}`);
  await olga.goto("/notifications");
  await expect(olga.getByText("Nothing new.")).toBeVisible();

  await paul.goto(event);
  await paul.getByRole("button", { name: "I am going", exact: true }).click();
  await expect(paul.getByText("You are going.")).toBeVisible();

  // Arrive sans recharger, puis le compteur disparaît après lecture.
  const notification = olga.getByRole("button", { name: `Paul Participe is coming to Soupe ${suffix}` });
  await expect(notification).toBeVisible({ timeout: 10_000 });
  await expect(olga.getByRole("link", { name: "Notifications 1 new" })).toBeVisible();
  await expectAccessible(olga);
  await notification.click();
  await expect(olga).toHaveURL(event);
  await olga.goto("/notifications");
  await expect(olga.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
});

test("les adresses de données refusent les visiteurs", async ({ request }) => {
  expect((await request.get("/api/realtime-token")).status()).toBe(401);
  expect((await request.get("/api/places?q=Paris")).status()).toBe(401);
  expect((await request.get("/api/contacts?q=ol")).status()).toBe(403);
  expect(await (await request.get("/api/unread")).json()).toBe(0);
});
