import { createEvent, createGroup, expect, expectAccessible, test } from "./fixtures";

test("recherche : trouve malgré une faute, jamais ce qui est privé", async ({ page, signedUp }) => {
  const owner = await signedUp("Olga");
  const word = `quilx${Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 6)}`;
  const open = await createGroup(owner, `Atelier ${word}`);
  await createEvent(owner, open, `Rencontre ${word}`);
  const hidden = await createGroup(owner, `Cercle ${word}`, true);
  await createEvent(owner, hidden, `Réunion ${word}`);

  await page.goto("/");
  await expect(async () => {
    await page.goto(`/search?q=${word}`);
    await expect(page.getByRole("link", { name: `Nature Atelier ${word}` })).toBeVisible({ timeout: 500 });
    await expect(page.getByRole("link", { name: `Rencontre ${word}` })).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByText(`Cercle ${word}`)).toHaveCount(0);
  await expect(page.getByText(`Réunion ${word}`)).toHaveCount(0);
  await expectAccessible(page);

  // Depuis l'accueil, avec une lettre en trop.
  await page.goto("/");
  await page.getByLabel("What do you feel like doing?").fill(`${word}e`);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: `Nature Atelier ${word}` })).toBeVisible();

  // Un groupe rendu privé disparaît tout de suite, avec ses événements.
  await owner.goto(`${open}/settings`);
  await owner.getByLabel("Private group").check();
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByText("Saved.")).toBeVisible();
  await page.goto(`/search?q=${word}`);
  await expect(page.getByText("Nothing matches")).toBeVisible();
});
