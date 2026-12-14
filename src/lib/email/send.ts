import "server-only";
import { Resend } from "resend";

type Email = { to: string; subject: string; html: string; text: string };

let client: Resend | null = null;

/**
 * Sends a transactional email via Resend.
 * Without RESEND_API_KEY (local dev), the email is printed to the server console instead,
 * so verification/reset links can still be clicked.
 */
export async function sendEmail(email: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY and EMAIL_FROM must be set in production");
    }
    console.info(
      `\n──── [dev email] ────\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n─────────────────────\n`,
    );
    return;
  }

  client ??= new Resend(apiKey);
  const { error } = await client.emails.send({ from, ...email });
  if (error) throw new Error(`Email send failed: ${error.message}`);
}
