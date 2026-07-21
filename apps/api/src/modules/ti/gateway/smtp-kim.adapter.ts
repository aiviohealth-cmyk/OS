import { createTransport } from "nodemailer";
import type { Transporter } from "nodemailer";
import Poplib from "poplib";
import { simpleParser } from "mailparser";
import { TiGatewayNotConfiguredError } from "./stub.adapter.js";
import type {
  KimInboxMessage,
  KimSendRequest,
  KimSendResult,
  TiGatewayAdapter,
  VzdEintragsResult,
} from "./ti-gateway.interface.js";

const DIENSTKENNUNG_MAP: Record<string, string> = {
  "urn:dgc:abrechnungsdaten:1": "§105-Abrechnung",
  "urn:dgc:earztbrief:1": "eArztbrief",
  "urn:dgc:medikationsplan:1": "Medikationsplan",
  "urn:dgc:bfarm-nf:1": "Notfalldaten (NFD)",
  "urn:dgc:bfarm-nfd:1": "Notfalldaten (NFD)",
  "urn:dgc:epb:1": "elektronischer Patientenbrief",
};

export function parseDienstkennung(headerValue: string | undefined): string | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  return DIENSTKENNUNG_MAP[trimmed] ?? trimmed;
}

const GATEWAY_HOSTS: Record<
  string,
  { smtpHost: string; smtpPort: number; pop3Host: string; pop3Port: number }
> = {
  rise: {
    smtpHost: "smtp.rise-gematik.de",
    smtpPort: 25,
    pop3Host: "pop3.rise-gematik.de",
    pop3Port: 995,
  },
  famedly: {
    smtpHost: "smtp.famedly.de",
    smtpPort: 25,
    pop3Host: "pop3.famedly.de",
    pop3Port: 995,
  },
  akquinet: {
    smtpHost: "kim-smtp.akquinet.de",
    smtpPort: 25,
    pop3Host: "kim-pop3.akquinet.de",
    pop3Port: 995,
  },
  eigener: { smtpHost: "", smtpPort: 587, pop3Host: "", pop3Port: 995 },
};

function getGatewayConfig(provider?: string | null): {
  smtpHost: string;
  smtpPort: number;
  pop3Host: string;
  pop3Port: number;
} {
  if (process.env["KIM_SMTP_HOST"]) {
    return {
      smtpHost: process.env["KIM_SMTP_HOST"],
      smtpPort: Number(process.env["KIM_SMTP_PORT"] ?? 587),
      pop3Host: process.env["KIM_POP3_HOST"] ?? "localhost",
      pop3Port: Number(process.env["KIM_POP3_PORT"] ?? 995),
    };
  }
  if (provider && GATEWAY_HOSTS[provider]) {
    const cfg = GATEWAY_HOSTS[provider]!;
    if (!cfg.smtpHost) {
      throw new TiGatewayNotConfiguredError(
        "KIM-SMTP-Gateway 'eigener' benötigt KIM_SMTP_HOST-Umgebungsvariable."
      );
    }
    return {
      smtpHost: cfg.smtpHost,
      smtpPort: cfg.smtpPort,
      pop3Host: cfg.pop3Host || cfg.smtpHost,
      pop3Port: cfg.pop3Port,
    };
  }
  throw new TiGatewayNotConfiguredError(
    "KIM-SMTP-Gateway nicht konfiguriert — TI-Gateway-Partner oder KIM_SMTP_HOST fehlt."
  );
}

export class SmtpKimAdapter implements TiGatewayAdapter {
  private transportCache: Map<string, Transporter> = new Map();

  private getTransport(smtpHost: string, smtpPort: number): Transporter {
    const key = `${smtpHost}:${smtpPort}`;
    const cached = this.transportCache.get(key);
    if (cached) return cached;

    const transport = createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      tls: { minVersion: "TLSv1.2" },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    });

    this.transportCache.set(key, transport);
    return transport;
  }

  async kimSend(request: KimSendRequest): Promise<KimSendResult> {
    const { smtpHost, smtpPort } = getGatewayConfig(process.env["KIM_GATEWAY_PROVIDER"]);

    const transport = this.getTransport(smtpHost, smtpPort);

    const info = await transport.sendMail({
      from: request.absenderKim,
      to: request.empfaengerKim,
      subject: request.betreff,
      text: request.nachrichtBody,
      headers: request.dienstkennung ? { "X-KIM-Dienstkennung": request.dienstkennung } : {},
      attachments: request.anhaenge?.map((a) => ({
        filename: a.dateiname,
        contentType: a.mimeType,
        content: Buffer.from(a.inhaltBase64, "base64"),
      })),
    });

    return { gatewayMessageId: info.messageId };
  }

  async kimFetchInbox(kimAdresse: string, since?: Date): Promise<KimInboxMessage[]> {
    const { pop3Host, pop3Port } = getGatewayConfig(process.env["KIM_GATEWAY_PROVIDER"]);

    if (!pop3Host) return [];

    const messages = await new Promise<KimInboxMessage[]>((resolve, reject) => {
      const client = new Poplib({
        hostname: pop3Host,
        port: pop3Port,
        tls: pop3Port === 995,
        timeout: 30_000,
      });

      const results: KimInboxMessage[] = [];

      client.on("error", (err: Error) => {
        client.quit();
        reject(err);
      });

      client.on("invalid-state", () => {
        client.quit();
        resolve(results);
      });

      client.on("connect", () => {
        const password = process.env["KIM_POP3_PASSWORD"] ?? "";
        client.login(kimAdresse, password);
      });

      client.on("login", (status: boolean) => {
        if (!status) {
          client.quit();
          resolve(results);
          return;
        }
        client.list();
      });

      let msgCount = 0;
      let processedCount = 0;

      client.on("list", (_status: boolean, count: number) => {
        msgCount = count;
        if (msgCount === 0) {
          client.quit();
          resolve(results);
          return;
        }

        for (let i = 1; i <= msgCount; i++) {
          client.retr(i);
        }
      });

      client.on("retr", async (_status: boolean, msgnumber: number, data: unknown) => {
        processedCount++;
        try {
          const raw = typeof data === "string" ? data : "";
          if (!raw) {
            if (processedCount >= msgCount) {
              client.quit();
              resolve(results);
            }
            return;
          }

          const parsed = await simpleParser(raw);

          const headers = parsed.headers?.get("x-kim-dienstkennung");
          const dienstkennung = parseDienstkennung(
            Array.isArray(headers) ? headers[0] : (headers ?? undefined)
          );

          results.push({
            gatewayMessageId: parsed.messageId ?? `pop3-${msgnumber}-${Date.now()}`,
            absenderKim: parsed.from?.text ?? "",
            empfaengerKim: kimAdresse,
            betreff: parsed.subject ?? "",
            nachrichtBody: parsed.text ?? "",
            empfangenAm: new Date(),
            dienstkennung,
            anhaenge: (parsed.attachments ?? []).map((att) => ({
              dateiname: att.filename ?? "attachment",
              mimeType: att.contentType ?? "application/octet-stream",
              groesseBytes: att.size,
            })),
          });

          if (processedCount >= msgCount) {
            client.quit();
            resolve(results);
          }
        } catch {
          if (processedCount >= msgCount) {
            client.quit();
            resolve(results);
          }
        }
      });
    });

    return messages;
  }

  async vzdLookup(_ikNummer: string): Promise<VzdEintragsResult | null> {
    return null;
  }
}
