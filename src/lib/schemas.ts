import { z } from "zod";

/** Règles de saisie, contrôlées par le serveur. Chaque message est une clé de « errors » dans messages/*.json. */
export const email = z.string().trim().toLowerCase().max(254, "email").pipe(z.email("email"));
export const password = z.string().min(10, "passwordLength").max(72, "passwordLength");
export const fullName = z.string().trim().min(1, "required").max(80, "tooLong");

export const signInSchema = z.object({ email, password: z.string().min(1, "required").max(200, "required") });
export const signUpSchema = z.object({ full_name: fullName, email, password });
export const forgotSchema = z.object({ email });
export const newPasswordSchema = z.object({ password });
