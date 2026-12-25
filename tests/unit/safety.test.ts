import { expect, it } from "vitest";
import { z } from "zod";
import { keepValues, parseForm } from "@/lib/form";
import { safePath } from "@/lib/safe-path";
import { password } from "@/lib/schemas";

it("ne garde que les adresses de ce site", () => {
  expect(safePath("/group/all?category=tech")).toBe("/group/all?category=tech");
  for (const value of ["https://pirate.invalid", "//pirate.invalid", "/\\pirate.invalid", "/..//pirate.invalid/x", "/\tx", "javascript:alert(1)", null, 3]) {
    expect(safePath(value, "/fr")).toBe("/fr");
  }
});

it("compte la longueur d'un mot de passe comme le service de connexion, en octets", () => {
  expect(password.safeParse("é".repeat(36)).success).toBe(true);
  expect(password.safeParse("é".repeat(40)).success).toBe(false);
});

it("ne renvoie jamais un mot de passe dans la page", () => {
  const form = new FormData();
  form.set("email", "a@b.fr");
  form.set("password", "secret");
  form.set("file", new File(["x"], "x.png"));
  expect(keepValues(form)).toEqual({ email: "a@b.fr" });
});

it("traduit chaque erreur, même inconnue", () => {
  const schema = z.object({ name: z.string().max(2, "tooLong"), other: z.string() });
  const form = new FormData();
  form.set("name", "long");
  const { state } = parseForm(schema, form, (key) => `[${key}]`);
  expect(state?.fields).toEqual({ name: "[tooLong]", other: "[required]" });
});
