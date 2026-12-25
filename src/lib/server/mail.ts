import "server-only";
import { createTransport, type Transporter } from "nodemailer";
import { env } from "./env";

let transport: Transporter | undefined;

export const canSendMail = () => Boolean(env().SMTP_HOST);

function connect() {
  const { SMTP_HOST: host, SMTP_PORT: port, SMTP_USER: user, SMTP_PASS: pass } = env();
  return createTransport({
    host,
    port,
    secure: port === 465,
    // Un mot de passe ne part jamais sur une connexion en clair.
    requireTLS: Boolean(user) && port !== 465,
    ...(user && { auth: { user, pass } }),
    connectionTimeout: 10_000,
    socketTimeout: 10_000,
  });
}

/** Envoie un message en texte simple ; vrai si le serveur d'e-mails l'a accepté. */
export async function sendMail(mail: { to: string; subject: string; text: string; unsubscribe?: string }): Promise<boolean> {
  if (!canSendMail()) return false;
  const { unsubscribe, ...message } = mail;
  try {
    await (transport ??= connect()).sendMail({
      ...message,
      from: { name: "OpenMeet", address: env().SMTP_FROM },
      ...(unsubscribe && { headers: { "List-Unsubscribe": `<${unsubscribe}>` } }),
    });
    return true;
  } catch (error) {
    console.error("E-mail non envoyé :", error instanceof Error ? error.message : error);
    return false;
  }
}
