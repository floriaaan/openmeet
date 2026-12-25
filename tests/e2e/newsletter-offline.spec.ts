import { expect, expectAccessible, receivedMail, test, uniqueEmail } from "./fixtures";

test("newsletter : inscription confirmée par e-mail, lien à usage unique, désinscription", async ({ page, request }) => {
  const email = uniqueEmail();
  await page.goto("/fr");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Je m’inscris" }).click();
  await expect(page.getByText("Ouvrez le lien que nous venons d’envoyer")).toBeVisible();
  const { subject, links } = await receivedMail(request, email);
  expect(subject).toBe("Confirmez votre inscription à OpenMeet");
  const [confirm, leave] = links.map((link) => new URL(link)).map(({ pathname, search }) => pathname + search);

  await page.goto(confirm!);
  await expectAccessible(page);
  await page.getByLabel(/^Votre nom/).fill("Lou");
  await page.getByRole("button", { name: "Confirmer mon inscription" }).click();
  await expect(page.getByText("Votre inscription est confirmée.")).toBeVisible();
  await page.goto(confirm!);
  await page.getByRole("button", { name: "Confirmer mon inscription" }).click();
  await expect(page.getByText("Ce lien a expiré")).toBeVisible();

  // Une adresse déjà inscrite reçoit la même réponse qu'une nouvelle.
  await page.goto("/fr");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Je m’inscris" }).click();
  await expect(page.getByText("Ouvrez le lien que nous venons d’envoyer")).toBeVisible();

  // Le code de désinscription d'une autre adresse ne passe pas.
  const forged = leave!.replace(/leave=[0-9a-f-]{36}/, "leave=00000000-0000-4000-8000-000000000000");
  await page.goto(forged);
  await page.getByRole("button", { name: "Me désinscrire" }).click();
  await expect(page.getByText("Ce lien a expiré")).toBeVisible();
  await page.goto(leave!);
  await page.getByRole("button", { name: "Me désinscrire" }).click();
  await expect(page.getByText("Votre adresse est effacée.")).toBeVisible();
});

test("sans connexion, une page l'explique ; au retour, le site revient", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await context.setOffline(true);
  await page.goto("/group/all");
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  await expect(page.getByText("Vous êtes hors ligne")).toBeVisible();
  expect(await page.getByRole("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expectAccessible(page);
  await context.setOffline(false);
  await page.getByRole("link", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "All groups" })).toBeVisible();
  // Rien d'autre que cette page n'est gardé sur l'appareil.
  expect(await page.evaluate(async () => (await (await caches.open("openmeet-offline-1")).keys()).map(({ url }) => new URL(url).pathname))).toEqual(["/offline.html", "/logo.svg"]);
});
