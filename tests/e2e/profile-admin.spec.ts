import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { createGroup, expect, expectAccessible, PASSWORD, test, uniqueEmail } from "./fixtures";

/** Donne le rôle admin comme le fait l'installation : directement dans la base jetable. */
const makeAdmin = (profile: string) =>
  execFileSync("docker", ["exec", "openmeet-test-db-1", "psql", "-U", "postgres", "-qc", `insert into public.app_admins (user_id) values ('${profile.split("/").pop()}')`]);

test("profil : informations publiques et privées, photo, mot de passe, suppression", async ({ page, signedUp }) => {
  const [me, other] = await Promise.all([signedUp("Inès"), signedUp("Curieux")]);
  await me.goto("/profile/settings");
  await expectAccessible(me);
  await me.getByLabel("Name").fill("Inès Garcia");
  await me.getByLabel("A few words about you").fill("J'aime la randonnée.");
  const photo = await sharp({ create: { width: 500, height: 300, channels: 3, background: "tomato" } }).png().toBuffer();
  await me.getByLabel("Photo", { exact: true }).setInputFiles({ name: "moi.png", mimeType: "image/png", buffer: photo });
  await me.getByRole("button", { name: "Save" }).first().click();
  await expect(me.getByText("Saved.")).toBeVisible();
  await me.getByLabel("Phone").fill("06 12 34 56 78");
  await me.getByRole("button", { name: "Save" }).last().click();
  await expect(me.getByText("Saved.")).toHaveCount(2);
  await me.reload();
  await expect(me.getByLabel("Phone")).toHaveValue("06 12 34 56 78");

  await me.getByRole("link", { name: "See my public profile" }).click();
  await expect(me.getByRole("heading", { level: 1 })).toHaveText("Inès Garcia");
  const profile = new URL(me.url()).pathname;
  // Ni l'e-mail ni le téléphone ne partent vers quelqu'un d'autre.
  for (const visitor of [page, other]) {
    await visitor.goto(profile);
    await expect(visitor.getByText("J'aime la randonnée.")).toBeVisible();
    const html = await visitor.content();
    expect(html).not.toContain("06 12 34 56 78");
    expect(html).not.toMatch(/@test\.invalid/);
  }
  const picture = page.getByRole("main").locator("img").first();
  expect((await page.request.get((await picture.getAttribute("src"))!)).headers()["content-type"]).toBe("image/webp");

  await me.goto("/profile/settings");
  const [emailForm, passwordForm] = [
    me.locator("form").filter({ has: me.getByRole("button", { name: "Change my address" }) }),
    me.locator("form").filter({ has: me.getByRole("button", { name: "Change my password" }) }),
  ];
  await emailForm.getByLabel("New e-mail address").fill(uniqueEmail());
  await emailForm.getByLabel("Current password").fill("pas le bon");
  await emailForm.getByRole("button").click();
  await expect(emailForm.getByText("This password is not correct.")).toBeVisible();
  await passwordForm.getByLabel("New password").fill("encore un mot de passe");
  await passwordForm.getByLabel("Current password").fill(PASSWORD);
  await passwordForm.getByRole("button").click();
  await expect(passwordForm.getByText("Your password is changed.")).toBeVisible();

  await me.getByRole("button", { name: "Delete my account" }).click();
  const dialog = me.getByRole("dialog");
  await dialog.getByLabel("Current password").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Delete for good" }).click();
  await expect(dialog.getByText("This password is not correct.")).toBeVisible();
  await dialog.getByLabel("Current password").fill("encore un mot de passe");
  await dialog.getByRole("button", { name: "Delete for good" }).click();
  await expect(me.getByRole("link", { name: "Sign in" })).toBeVisible();
  expect((await page.goto(profile))?.status()).toBe(404);
});

test("admin : refusé aux autres, signalement d'un groupe privé, annonce", async ({ page, signedUp }) => {
  const [admin, owner] = await Promise.all([signedUp("Ada Admin"), signedUp("Olga")]);
  for (const url of ["/admin", "/admin/security", "/admin/settings", "/admin/themes"]) {
    expect((await owner.goto(url))?.status()).toBe(404);
  }
  await admin.goto("/profile/settings");
  makeAdmin((await admin.getByRole("link", { name: "See my public profile" }).getAttribute("href"))!);

  const name = `Cercle ${Math.random().toString(36).slice(2, 8)}`;
  const group = await createGroup(owner, name, true);
  await owner.goto(group);
  await owner.getByRole("button", { name: "Report" }).click();
  await owner.getByRole("button", { name: "Send the report" }).click();
  await expect(owner.getByText("An administrator will look at it.")).toBeVisible();

  // Avant ouverture, l'admin ne lit pas le groupe privé.
  await admin.goto(group);
  await expect(admin.getByText("This group is private")).toBeVisible();
  for (const url of ["/admin", "/admin/themes", "/admin/settings", "/admin/security"]) {
    expect((await admin.goto(url))?.status()).toBe(200);
    await expectAccessible(admin);
  }
  const report = admin.getByRole("listitem").filter({ hasText: `Private: ${name}` });
  await report.getByRole("button", { name: "Open for one hour" }).click();
  await expect(admin.getByText("On marche, on parle.")).toBeVisible();
  await admin.goto("/admin/security");
  await expect(admin.getByText("opened a private group").first()).toBeVisible();
  await report.getByRole("button", { name: "Mark as handled" }).click();
  await expect(report.getByText("Handled")).toBeVisible();

  await admin.goto("/admin/settings");
  await admin.getByLabel("E-mail address of an existing account").fill(uniqueEmail());
  await admin.getByRole("button", { name: "Make admin" }).click();
  await expect(admin.getByText("No account uses this address.")).toBeVisible();
  const title = `Travaux ${name}`;
  await admin.getByLabel("Title").fill(title);
  await admin.getByRole("button", { name: "Publish" }).click();
  await expect(admin.getByText("Published.")).toBeVisible();
  await page.goto("/blog");
  await expect(page.getByText(title)).toBeVisible();
  await admin.reload();
  const row = admin.getByRole("listitem").filter({ hasText: title });
  await row.getByRole("button", { name: "Delete" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(title)).toHaveCount(0);
});

test("agenda personnel : participations et favoris", async ({ signedUp }) => {
  const me = await signedUp("Lou");
  await me.goto("/agenda");
  await expect(me.getByText("Nothing planned yet.")).toBeVisible();
  const name = `Favori ${Math.random().toString(36).slice(2, 8)}`;
  await me.goto(await createGroup(me, name));
  await me.getByRole("button", { name: "Add to favourites" }).click();
  await expect(me.getByRole("button", { name: "Remove from favourites" })).toBeVisible();
  await me.goto("/agenda");
  await expect(me.getByText(name)).toBeVisible();
});
