export class SmsService {
  private accountSid: string | undefined;
  private authToken: string | undefined;
  private fromNumber: string | undefined;

  constructor() {
    this.accountSid = process.env["TWILIO_ACCOUNT_SID"];
    this.authToken = process.env["TWILIO_AUTH_TOKEN"];
    this.fromNumber = process.env["TWILIO_FROM_NUMBER"];
  }

  available(): boolean {
    return !!(this.accountSid && this.authToken && this.fromNumber);
  }

  async sendOtp(to: string, code: string): Promise<void> {
    const body = `Ihr Orai Care-Verifizierungscode: ${code}. Gültig 10 Minuten.`;

    if (!this.available()) {
      console.info(`[SMS-MOCK] ${to} → ${code}`);
      return;
    }

    const auth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64");
    const formBody = new URLSearchParams({
      To: to,
      From: this.fromNumber!,
      Body: body,
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formBody.toString(),
      }
    );

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Twilio SMS failed: ${response.status} ${errBody}`);
    }
  }
}
