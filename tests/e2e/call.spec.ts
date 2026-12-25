import type { Page } from "@playwright/test";
import { createEvent, createGroup, expect, expectAccessible, test } from "./fixtures";

// Caméra et micro simulés par le navigateur.
test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] } });

/** Vrai si l'image de l'autre personne arrive et avance, pas seulement si son cadre existe. */
const seesMoving = (page: Page, name: string) =>
  expect
    .poll(() =>
      page
        .getByRole("listitem")
        .filter({ hasText: name })
        .locator("video")
        .evaluate(async (video: HTMLVideoElement) => {
          const before = video.currentTime;
          await new Promise((resolve) => setTimeout(resolve, 300));
          return video.videoWidth > 0 && video.currentTime > before;
        })
        .catch(() => false),
    )
    .toBe(true);

test("appel vidéo : réservé aux participants, image et son dans les deux sens", async ({ page, signedUp }) => {
  const [olga, paul, zoe] = await Promise.all([signedUp("Olga"), signedUp("Paul"), signedUp("Zoé")]);
  const suffix = Math.random().toString(36).slice(2, 8);
  const event = await createEvent(olga, await createGroup(olga, `Visio ${suffix}`), `Café ${suffix}`);

  await page.goto(`${event}/call`);
  await expect(page).toHaveURL(/\/auth/);
  await zoe.goto(`${event}/call`);
  await expect(zoe.getByText("Only the people taking part")).toBeVisible();
  await expect(zoe.getByRole("button", { name: "Join the video call" })).toHaveCount(0);

  await paul.goto(event);
  await paul.getByRole("button", { name: "I am going", exact: true }).click();
  for (const person of [olga, paul]) {
    await person.goto(event);
    // Le code de l'appel, lourd, n'est chargé qu'au clic.
    await person.getByRole("link", { name: "Join the video call" }).click();
    await person.getByRole("button", { name: "Join the video call" }).click();
  }
  await seesMoving(olga, "Paul");
  await seesMoving(paul, "Olga");
  await expect(paul.getByRole("listitem").filter({ hasText: "Olga" }).locator("audio")).toHaveCount(1);
  await expectAccessible(olga);

  await olga.getByRole("button", { name: "Microphone" }).click();
  await expect(paul.getByRole("listitem").filter({ hasText: "Olga" })).toContainText("Microphone off");
  await olga.getByRole("button", { name: "Leave the call" }).click();
  await expect(olga.getByRole("button", { name: "Join the video call" })).toBeVisible();
  await expect(paul.getByRole("listitem").filter({ hasText: "Olga" })).toHaveCount(0);
});
