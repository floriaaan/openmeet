import { expect, PASSWORD, test, uniqueEmail } from "./fixtures";

const MAILPIT = "http://127.0.0.1:8025";

test("inscription, déconnexion, connexion, puis retour à la page demandée", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/auth/register");
  await page.getByLabel("Name").fill("Camille Durand");
  await page.getByLabel("E-mail address").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await page.getByRole("button", { name: "Your account" }).click();
  await expect(page.getByText("Camille Durand")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

  await page.goto("/auth?next=/blog");
  await page.getByLabel("E-mail address").fill(email);
  await page.getByLabel("Password").fill("mauvais mot de passe");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Wrong e-mail" })).toBeVisible();
  // La saisie reste, sauf le mot de passe.
  await expect(page.getByLabel("E-mail address")).toHaveValue(email);
  await expect(page.getByLabel("Password")).toHaveValue("");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/blog");
  await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();
});

test("le serveur refuse une inscription incomplète et le dit champ par champ", async ({ page }) => {
  await page.goto("/fr/auth/register");
  await page.getByLabel("Nom").fill("Camille");
  await page.getByLabel("Adresse e-mail").fill("pas une adresse");
  await page.getByLabel("Mot de passe").fill("court");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Entrez une adresse valable")).toBeVisible();
  await expect(page.getByText("Utilisez entre 10 et 72 caractères")).toBeVisible();
  await expect(page.getByLabel("Nom")).toHaveValue("Camille");
});

test("un lien piégé ne renvoie pas vers un autre site", async ({ page }) => {
  for (const next of ["https://pirate.invalid", "//pirate.invalid", "/\\pirate.invalid"]) {
    await page.goto(`/auth?next=${encodeURIComponent(next)}`);
    expect(await page.locator("input[name=next]").inputValue()).toBe("/");
  }
});

test("mot de passe oublié : lien reçu par e-mail, nouveau mot de passe", async ({ page, request }) => {
  const email = uniqueEmail();
  await page.goto("/fr/auth/register");
  await page.getByLabel("Nom").fill("Lou");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.getByRole("button", { name: "Votre compte" }).waitFor();
  await page.context().clearCookies();

  await page.goto("/fr/auth/forgot");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByText("le lien est en route")).toBeVisible();

  let link = "";
  await expect(async () => {
    const found = await (await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    expect(found.messages[0].Subject).toBe("Votre nouveau mot de passe");
    const message = await (await request.get(`${MAILPIT}/api/v1/message/${found.messages[0].ID}`)).json();
    link = message.HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
  }).toPass();
  const { pathname, search } = new URL(link);
  await page.goto(pathname + search);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Nouveau mot de passe").fill("un autre mot de passe");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page).toHaveURL("/fr");

  // Le lien ne sert qu'une fois.
  await page.context().clearCookies();
  await page.goto(pathname + search);
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Ce lien a expiré")).toBeVisible();
});

test("les essais répétés sont bloqués", async ({ page }) => {
  await page.goto("/auth");
  const email = uniqueEmail();
  for (let attempt = 0; attempt <= 10; attempt++) {
    await page.getByLabel("E-mail address").fill(email);
    await page.getByLabel("Password").fill("mauvais mot de passe");
    const answer = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name: "Sign in" }).click();
    await answer;
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  }
  await expect(page.getByText("Too many attempts")).toBeVisible();
});

test("la session n'est pas lisible par le JavaScript de la page", async ({ signedUp }) => {
  const page = await signedUp("Noa");
  const cookies = await page.context().cookies();
  const session = cookies.filter(({ name }) => name.startsWith("openmeet-session"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every(({ httpOnly, sameSite }) => httpOnly && sameSite === "Lax")).toBe(true);
});
