import nodemailer from "nodemailer";

<<<<<<< HEAD
function createTransport() {
=======
export interface EmailMessage {
  from?: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
}

const FROM = process.env["SMTP_FROM"] ?? "noreply@aivio.health";

// --- Transport selection ---

function isMailtrapConfigured(): boolean {
  return !!(process.env["MAILTRAP_API_TOKEN"] && process.env["MAILTRAP_INBOX_ID"]);
}

function isSendGridConfigured(): boolean {
  return !!process.env["SENDGRID_API_KEY"];
}

// Mailtrap Testing API — used in staging when MAILTRAP_API_TOKEN + MAILTRAP_INBOX_ID are set.
// Docs: https://api-docs.mailtrap.io/docs/mailtrap-api-docs/bcf61cdc1547e-send-email-early-access
async function sendViaMailtrap(msg: EmailMessage): Promise<void> {
  const token = process.env["MAILTRAP_API_TOKEN"]!;
  const inboxId = process.env["MAILTRAP_INBOX_ID"]!;

  const fromEmail = (msg.from ?? FROM).match(/<(.+)>/)?.[1] ?? msg.from ?? FROM;

  const response = await fetch(`https://sandbox.api.mailtrap.io/api/send/${inboxId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: { email: fromEmail, name: "Aivio Health" },
      to: [{ email: msg.to }],
      subject: msg.subject,
      html: msg.html,
      ...(msg.text ? { text: msg.text } : {}),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Mailtrap API error ${response.status}: ${body}`);
  }
}

// SendGrid SMTP relay — used in production when SENDGRID_API_KEY is set.
async function sendViaSendGrid(msg: EmailMessage): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: "smtp.sendgrid.net",
    port: 587,
    secure: false,
    auth: { user: "apikey", pass: process.env["SENDGRID_API_KEY"]! },
  });

  await transporter.sendMail({
    from: msg.from ?? FROM,
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    ...(msg.text ? { text: msg.text } : {}),
  });
}

// Generic SMTP — used in local dev (e.g., Mailpit on localhost:1025).
function createGenericTransport() {
>>>>>>> develop
  return nodemailer.createTransport({
    host: process.env["SMTP_HOST"] ?? "localhost",
    port: Number(process.env["SMTP_PORT"] ?? 1025),
    auth: process.env["SMTP_USER"]
      ? { user: process.env["SMTP_USER"], pass: process.env["SMTP_PASS"] ?? "" }
      : undefined,
    secure: false,
  });
}

<<<<<<< HEAD
const FROM = process.env["SMTP_FROM"] ?? "noreply@aivio.health";

=======
// Environment-aware send: Mailtrap (staging) → SendGrid (prod) → generic SMTP (dev).
export async function sendSequenceEmail(msg: EmailMessage): Promise<void> {
  if (isMailtrapConfigured()) {
    await sendViaMailtrap(msg);
  } else if (isSendGridConfigured()) {
    await sendViaSendGrid(msg);
  } else {
    await createGenericTransport().sendMail({
      from: msg.from ?? FROM,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      ...(msg.text ? { text: msg.text } : {}),
    });
  }
}

// Admin notification email (production-ready setup confirmation).
>>>>>>> develop
export async function sendProductionReadyEmail(opts: {
  to: string;
  name: string;
  loginUrl: string;
  adminPassword: string;
}): Promise<void> {
<<<<<<< HEAD
  const transporter = createTransport();
  await transporter.sendMail({
=======
  await sendSequenceEmail({
>>>>>>> develop
    from: FROM,
    to: opts.to,
    subject: "Ihr AIvio-Produktivsystem ist bereit",
    text: [
      "Hallo,",
      "",
      `Ihr Produktivsystem für ${opts.name} wurde erfolgreich eingerichtet.`,
      "",
      `Login: ${opts.loginUrl}`,
      `E-Mail: ${opts.to}`,
      `Passwort: ${opts.adminPassword}`,
      "",
      "Bitte ändern Sie Ihr Passwort nach dem ersten Login.",
      "",
      "Mit freundlichen Grüßen,",
      "Ihr AIvio-Team",
    ].join("\n"),
    html: `
<!DOCTYPE html>
<html lang="de">
<body style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
<<<<<<< HEAD
  <h2 style="color:#111">Ihr AIvio-Produktivsystem ist bereit 🎉</h2>
=======
  <h2 style="color:#111">Ihr AIvio-Produktivsystem ist bereit</h2>
>>>>>>> develop
  <p>Hallo,</p>
  <p>Ihr Produktivsystem für <strong>${escapeHtml(opts.name)}</strong> wurde erfolgreich eingerichtet und ist sofort nutzbar.</p>
  <table style="background:#f4f4f4;padding:16px;border-radius:8px;width:100%">
    <tr><td><strong>Login</strong></td><td><a href="${opts.loginUrl}">${opts.loginUrl}</a></td></tr>
    <tr><td><strong>E-Mail</strong></td><td>${escapeHtml(opts.to)}</td></tr>
    <tr><td><strong>Passwort</strong></td><td><code>${escapeHtml(opts.adminPassword)}</code></td></tr>
  </table>
  <p style="color:#666;font-size:13px">Bitte ändern Sie Ihr Passwort nach dem ersten Login unter Einstellungen → Sicherheit.</p>
  <hr style="margin:24px 0;border:none;border-top:1px solid #eee">
  <p style="color:#999;font-size:12px">AIvio GmbH · Datenschutz · Impressum</p>
</body>
</html>`,
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
