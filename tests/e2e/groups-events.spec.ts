import { addEvents } from "./data";
import sharp from "sharp";
import { createEvent, createGroup, expect, expectAccessible, inDays, test } from "./fixtures";

const unique = (label: string) => `${label} ${Math.random().toString(36).slice(2, 8)}`;

test("groupe public : création, adhésion, départ, réglages réservés aux organisateurs", async ({ signedUp }) => {
  const [owner, member] = await Promise.all([signedUp("Olga Propriétaire"), signedUp("Marc Membre")]);
  const name = unique("Marcheurs");
  const url = await createGroup(owner, name);
  await expectAccessible(owner);

  await member.goto(url);
  await expect(member.getByText("1 member", { exact: true })).toBeVisible();
  await member.getByRole("button", { name: "Join the group" }).click();
  await expect(member.getByText("2 members")).toBeVisible();
  await expect(member.getByText("Marc Membre").last()).toBeVisible();
  // Un simple membre n'accède pas aux réglages.
  await expect(member.getByRole("link", { name: "Manage the group" })).toHaveCount(0);
  expect((await member.goto(`${url}/settings`))?.status()).toBe(404);

  await owner.goto(`${url}/settings`);
  await expectAccessible(owner);
  await owner.getByLabel("Group name").fill(`${name} bis`);
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByText("Saved.")).toBeVisible();
  await owner.getByRole("button", { name: "Make organizer" }).click();
  await expect(owner.getByRole("button", { name: "Make member" })).toBeVisible();
  await owner.getByRole("button", { name: "Make member" }).click();
  await expect(owner.getByRole("button", { name: "Make organizer" })).toBeVisible();

  await member.goto(url);
  await expect(member.getByRole("heading", { level: 1 })).toHaveText(`${name} bis`);
  await member.getByRole("button", { name: "Leave the group" }).click();
  await member.getByRole("dialog").getByRole("button", { name: "Leave the group" }).click();
  await expect(member.getByRole("button", { name: "Join the group" })).toBeVisible();

  await owner.goto(`${url}/settings`);
  await owner.getByRole("button", { name: "Delete the group" }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(owner).toHaveURL("/group/settings");
  expect((await owner.goto(url))?.status()).toBe(404);
});

test("groupe privé : invisible, puis ouvert par demande acceptée ou par invitation", async ({ page, signedUp }) => {
  const [owner, asker, guest] = await Promise.all([signedUp("Olga"), signedUp("Ana Demande"), signedUp("Gil Invité")]);
  const name = unique("Secret");
  const url = await createGroup(owner, name, true);
  const eventName = unique("Réunion");
  const event = await createEvent(owner, url, eventName, 1);
  await expect(owner.getByText("Private event")).toBeVisible();

  // Un visiteur ne voit que le nom, et seulement avec l'adresse exacte.
  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByText("On marche, on parle.")).toHaveCount(0);
  expect((await page.goto(event))?.status()).toBe(404);
  for (const list of ["/", "/group/all", "/event/all", `/event/all?day=${inDays(1).slice(0, 10)}`]) {
    await page.goto(list);
    await expect(page.getByText(name)).toHaveCount(0);
    await expect(page.getByText(eventName)).toHaveCount(0);
  }

  await asker.goto(url);
  await asker.getByRole("button", { name: "Ask to join" }).click();
  await expect(asker.getByText("Your request has been sent")).toBeVisible();
  expect((await asker.goto(event))?.status()).toBe(404);
  await owner.goto(`${url}/settings`);
  await expect(owner.getByText("Ana Demande")).toBeVisible();
  await owner.getByRole("button", { name: "Accept" }).click();
  await expect(owner.getByText("No request waiting.")).toBeVisible();
  await asker.goto(event);
  await expect(asker.getByRole("heading", { level: 1 })).toHaveText(eventName);

  await owner.getByRole("button", { name: "Create a link" }).click();
  const invite = (await owner.getByText("Copy this link now").innerText()).match(/\/group\/invite\/\w+/)![0];
  await guest.goto(invite);
  await guest.getByRole("button", { name: "Join the group" }).click();
  await expect(guest.getByText("3 members")).toBeVisible();

  // Retiré du groupe, il ne voit plus rien.
  await owner.goto(`${url}/settings`);
  await owner.getByText("Gil Invité").locator("xpath=ancestor::div[2]").getByRole("button", { name: "Remove" }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(owner.getByText("Gil Invité")).toHaveCount(0);
  await guest.goto(url);
  await expect(guest.getByText("This group is private")).toBeVisible();
  // Le lien gardé de côté ne le fait pas revenir.
  await guest.goto(invite);
  await guest.getByRole("button", { name: "Join the group" }).click();
  await expect(guest.getByText("This link has expired")).toBeVisible();
});

test("événement : création complète, participation, modification, suppression", async ({ page, signedUp }) => {
  const [owner, guest] = await Promise.all([signedUp("Olga"), signedUp("Paul Participant")]);
  const group = await createGroup(owner, unique("Photo"));
  const name = unique("Sortie");

  await owner.goto(`/event/create?group=${group.split("/").pop()}`);
  await owner.getByLabel("Event name").fill(name);
  await owner.getByLabel("Starts").fill(inDays(6));
  await owner.getByLabel("Ends").fill(inDays(5));
  await owner.getByLabel("Address").fill("Parc introuvable");
  await owner.getByRole("button", { name: "Find the address" }).click();
  await expect(owner.getByText("No address found")).toBeVisible();
  await owner.getByLabel("Address").fill("Parc du Gué");
  await owner.getByRole("button", { name: "Find the address" }).click();
  await owner.getByRole("button", { name: "Parc du Gué, Le Mans, France" }).click();
  await expect(owner.getByText("Place set on the map.")).toBeVisible();
  await owner.getByLabel("What is planned?").fill("On photographie.\nPuis on mange.");
  await owner.getByLabel(/^Link/).fill("http://pas-securise.fr");
  await owner.getByRole("button", { name: "Propose an event" }).click();
  // Les erreurs sont dites, la saisie reste.
  await expect(owner.getByText("The end must come after the start.")).toBeVisible();
  await expect(owner.getByText("starts with https://")).toBeVisible();
  await expect(owner.getByLabel("What is planned?")).toHaveValue("On photographie.\nPuis on mange.");
  await expectAccessible(owner);

  await owner.getByLabel("Ends").fill(inDays(6, "22:00"));
  await owner.getByLabel(/^Link/).fill("https://billets.example.org/a");
  const photo = await sharp({ create: { width: 800, height: 500, channels: 3, background: "teal" } }).withExif({ IFD0: { Copyright: "position-secrete" } }).jpeg().toBuffer();
  await owner.getByLabel(/^Picture/).setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: photo });
  await owner.getByLabel(/^Document/).setInputFiles({ name: "plan d’accès.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 plan") });
  await owner.getByRole("button", { name: "Propose an event" }).click();
  await expect(owner.getByRole("heading", { level: 1 })).toHaveText(name);
  const url = new URL(owner.url()).pathname;
  await expectAccessible(owner);

  // L'image est réencodée : plus aucune donnée cachée.
  const picture = await page.request.get(`/api/media${url.replace("event", "events")}/picture`);
  expect(picture.headers()["content-type"]).toBe("image/webp");
  expect((await picture.body()).includes("position-secrete")).toBe(false);
  const small = await page.request.get(`/api/media${url.replace("event", "events")}/picture?small`);
  expect((await sharp(await small.body()).metadata()).width).toBe(640);
  const document = await page.request.get(`/api/media${url.replace("event", "events")}/document`);
  expect(document.headers()["content-disposition"]).toContain("attachment");
  expect(await document.text()).toBe("%PDF-1.4 plan");

  await page.goto(url);
  await expect(page.getByText("Parc du Gué, Le Mans, France")).toBeVisible();
  await expect(page.getByText("Sign in to see the names.")).toBeVisible();
  await guest.goto(url);
  await guest.getByRole("button", { name: "I am going", exact: true }).click();
  await expect(guest.getByText("You are going.")).toBeVisible();
  await expect(guest.getByRole("link", { name: "Paul Participant" })).toBeVisible();
  await expect(guest.getByRole("link", { name: "Edit the event" })).toHaveCount(0);
  expect((await guest.goto(`${url}/edit`))?.status()).toBe(404);
  await guest.goto(url);
  await guest.getByRole("button", { name: "I am not going any more" }).click();
  await expect(guest.getByRole("button", { name: "I am going", exact: true })).toBeVisible();
  await guest.getByRole("button", { name: "Add to favourites" }).click();
  await expect(guest.getByRole("button", { name: "Remove from favourites" })).toBeVisible();

  await owner.goto(`${url}/edit`);
  await expect(owner.getByLabel("Starts")).toHaveValue(inDays(6));
  await owner.getByLabel("Event name").fill(`${name} bis`);
  await owner.getByLabel("Remove the current picture").check();
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByRole("heading", { level: 1 })).toHaveText(`${name} bis`);
  for (const size of ["", "?small"]) {
    expect((await page.request.get(`/api/media${url.replace("event", "events")}/picture${size}`)).status()).toBe(404);
  }

  await owner.goto(`${url}/edit`);
  await owner.getByRole("button", { name: "Delete the event" }).click();
  await owner.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(owner).toHaveURL(group);
  expect((await owner.goto(url))?.status()).toBe(404);
});

test("un fichier déguisé en image ou en document est refusé", async ({ signedUp }) => {
  const owner = await signedUp("Olga");
  await createGroup(owner, unique("Fichiers"));
  await owner.goto("/event/create");
  await owner.getByLabel("Event name").fill("Piège");
  await owner.getByLabel("Starts").fill(inDays(3));
  const page = Buffer.from("<html><script>alert(1)</script></html>");
  await owner.getByLabel(/^Picture/).setInputFiles({ name: "a.png", mimeType: "image/png", buffer: page });
  await owner.getByLabel(/^Document/).setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: page });
  await owner.getByRole("button", { name: "Propose an event" }).click();
  await expect(owner.getByText("This picture cannot be read")).toBeVisible();
  await expect(owner.getByText("Send a PDF or an image, 4 MB at most.")).toBeVisible();
});

test("listes : filtre par catégorie, par jour et par distance", async ({ page, signedUp, context }) => {
  const owner = await signedUp("Olga");
  const name = unique("Randonnée");
  const group = await createGroup(owner, name);
  const event = unique("Départ");
  await createEvent(owner, group, event, 9);

  await page.goto("/group/all");
  await page.getByRole("link", { name: "Food", exact: true }).click();
  await expect(page).toHaveURL(/category=food/);
  await expect(page.getByText(name)).toHaveCount(0);

  const day = inDays(9).slice(0, 10);
  await page.goto(`/event/all?day=${day}`);
  await expect(page.getByRole("link", { name: event })).toBeVisible();
  await expect(page.locator('[aria-current="date"]')).toHaveCount(1);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Show every day" }).click();
  await expect(page).toHaveURL("/event/all");

  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: -45.1234, longitude: -140.5678 });
  await page.getByRole("button", { name: "Near me" }).click();
  // La position partagée est arrondie.
  await expect(page).toHaveURL(/lat=-45\.12&lon=-140\.57/);
  await expect(page.getByText("Nothing planned here.")).toBeVisible();
  await page.getByRole("button", { name: "Show everywhere" }).click();
  await expect(page).toHaveURL(/\/event\/all\??$/);

  // Une valeur absurde est ignorée.
  expect((await page.goto("/event/all?day=hier&page=-4&category=x&lat=999"))?.status()).toBe(200);
});

test("signaler un groupe", async ({ signedUp }) => {
  const [owner, reporter] = await Promise.all([signedUp("Olga"), signedUp("Rita")]);
  const url = await createGroup(owner, unique("Signalé"));
  await reporter.goto(url);
  await reporter.getByRole("button", { name: "Report" }).click();
  await reporter.getByLabel("What is wrong?").selectOption("fraud");
  await reporter.getByRole("button", { name: "Send the report" }).click();
  await expect(reporter.getByText("An administrator will look at it.")).toBeVisible();
});

test("un groupe chargé montre tout, et l'écran le plus étroit suffit", async ({ signedUp }) => {
  const owner = await signedUp("Nora");
  const url = await createGroup(owner, unique("Chargé"));
  await addEvents(url.split("/").pop()!, 14);
  await owner.setViewportSize({ width: 320, height: 640 });
  for (const address of [url, "/", "/chat", "/profile/settings", "/fr/agenda"]) {
    await owner.goto(address);
    expect(await owner.evaluate(() => document.documentElement.scrollWidth), address).toBeLessThanOrEqual(320);
  }
  await owner.goto(url);
  await expect(owner.getByText("Sortie 12", { exact: true })).toBeVisible();
  await expect(owner.getByText("Sortie 14", { exact: true })).toHaveCount(0);
  await owner.getByRole("link", { name: "Show all" }).click();
  await expect(owner.getByText("Sortie 14", { exact: true })).toBeVisible();
});
