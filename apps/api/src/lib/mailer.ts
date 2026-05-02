import nodemailer from "nodemailer";

function createTransport() {
  return nodemailer.createTransport({
    host: process.env["SMTP_HOST"] ?? "localhost",
    port: Number(process.env["SMTP_PORT"] ?? 1025),
    auth:
      process.env["SMTP_USER"]
        ? { user: process.env["SMTP_USER"], pass: process.env["SMTP_PASS"] ?? "" }
        : undefined,
    secure: false,
  });
}

const FROM = process.env["SMTP_FROM"] ?? "noreply@aivio.health";

export async function sendProductionReadyEmail(opts: {
  to: string;
  name: string;
  loginUrl: string;
  adminPassword: string;
}): Promise<void> {
  const transporter = createTransport();
  await transporter.sendMail({
    from: FROM,
    to: opts.to,
    subject: "Ihr AIvio-Produktivsystem ist bereit",
    text: [
      `Hallo,`,
      ``,
      `Ihr Produktivsystem für ${opts.name} wurde erfolgreich eingerichtet.`,
      ``,
      `Login: ${opts.loginUrl}`,
      `E-Mail: ${opts.to}`,
      `Passwort: ${opts.adminPassword}`,
      ``,
      `Bitte ändern Sie Ihr Passwort nach dem ersten Login.`,
      ``,
      `Mit freundlichen Grüßen,`,
      `Ihr AIvio-Team`,
    ].join("\n"),
    html: `
<!DOCTYPE html>
<html lang="de">
<body style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px">
  <h2 style="color:#111">Ihr AIvio-Produktivsystem ist bereit 🎉</h2>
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
