import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// vi.hoisted() ensures these mocks are created before vi.mock() factories run,
// which is required in ESM mode where vi.mock() is hoisted above import declarations.
const { sendMailMock, createTransportMock } = vi.hoisted(() => {
  const sendMailMock = vi.fn().mockResolvedValue({ messageId: "mock-id" });
  const createTransportMock = vi.fn(() => ({ sendMail: sendMailMock }));
  return { sendMailMock, createTransportMock };
});

vi.mock("nodemailer", () => ({
  default: { createTransport: createTransportMock },
}));

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

import { sendSequenceEmail } from "../../../lib/mailer.js";

const baseMsg = {
  to: "test@example.com",
  subject: "Test Subject",
  html: "<p>Hello</p>",
};

describe("sendSequenceEmail — transport selection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // biome-ignore lint/performance/noDelete: process.env is special — setting to undefined stores string "undefined" (truthy); delete truly removes the key
    delete process.env["MAILTRAP_API_TOKEN"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["MAILTRAP_INBOX_ID"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["SENDGRID_API_KEY"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["SMTP_HOST"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["SMTP_FROM"];
  });

  afterEach(() => {
    // biome-ignore lint/performance/noDelete: process.env is special — setting to undefined stores string "undefined" (truthy); delete truly removes the key
    delete process.env["MAILTRAP_API_TOKEN"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["MAILTRAP_INBOX_ID"];
    // biome-ignore lint/performance/noDelete: same as above
    delete process.env["SENDGRID_API_KEY"];
  });

  it("routes to Mailtrap Testing API when MAILTRAP_API_TOKEN + MAILTRAP_INBOX_ID are set", async () => {
    process.env["MAILTRAP_API_TOKEN"] = "mt-token-abc";
    process.env["MAILTRAP_INBOX_ID"] = "12345";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200 });

    await sendSequenceEmail(baseMsg);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, opts] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://sandbox.api.mailtrap.io/api/send/12345");
    expect(opts.method).toBe("POST");
    expect((opts.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer mt-token-abc",
    );

    const body = JSON.parse(opts.body as string);
    expect(body.to).toEqual([{ email: "test@example.com" }]);
    expect(body.subject).toBe("Test Subject");
    expect(body.html).toBe("<p>Hello</p>");
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it("throws when Mailtrap API returns a non-OK response", async () => {
    process.env["MAILTRAP_API_TOKEN"] = "bad-token";
    process.env["MAILTRAP_INBOX_ID"] = "99999";
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 422,
      text: async () => "Unprocessable Entity",
    });

    await expect(sendSequenceEmail(baseMsg)).rejects.toThrow(
      "Mailtrap API error 422",
    );
  });

  it("routes to SendGrid SMTP when only SENDGRID_API_KEY is set", async () => {
    process.env["SENDGRID_API_KEY"] = "SG.test-key";
    sendMailMock.mockResolvedValueOnce({ messageId: "sg-id" });

    await sendSequenceEmail(baseMsg);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.sendgrid.net",
        port: 587,
        secure: false,
        auth: { user: "apikey", pass: "SG.test-key" },
      }),
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "test@example.com",
        subject: "Test Subject",
      }),
    );
  });

  it("falls back to generic SMTP on localhost when no provider vars are set", async () => {
    sendMailMock.mockResolvedValueOnce({ messageId: "local-id" });

    await sendSequenceEmail(baseMsg);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ host: "localhost", port: 1025 }),
    );
    expect(sendMailMock).toHaveBeenCalledOnce();
  });

  it("Mailtrap takes precedence over SendGrid when both provider vars are set", async () => {
    process.env["MAILTRAP_API_TOKEN"] = "mt-wins";
    process.env["MAILTRAP_INBOX_ID"] = "777";
    process.env["SENDGRID_API_KEY"] = "SG.also-set";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200 });

    await sendSequenceEmail(baseMsg);

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it("strips display name from 'Name <addr>' format for Mailtrap from.email", async () => {
    process.env["MAILTRAP_API_TOKEN"] = "tok";
    process.env["MAILTRAP_INBOX_ID"] = "1";
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200 });

    await sendSequenceEmail({
      ...baseMsg,
      from: "Aivio Health <noreply@aivio.health>",
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.from.email).toBe("noreply@aivio.health");
    expect(body.from.name).toBe("Aivio Health");
  });
});
