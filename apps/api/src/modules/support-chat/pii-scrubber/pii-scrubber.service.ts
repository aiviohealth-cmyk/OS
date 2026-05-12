export class PiiScrubberService {
  private readonly patterns = {
    // Match last 2 consecutive capitalized words (negative lookahead prevents matching 3+ word sequences from the start)
    name: /\b[A-Z][a-z]+\s+[A-Z][a-z]+(?!\s+[A-Z][a-z])\b/g,
    birthDate: /\b(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})\b/g,
    insuranceNumber: /\b[A-Z]{2}\d{12}\b/g,
    // German phone formats: optional country code (+49 ), area code (3-5 digits), subscriber (5-8 digits)
    phone: /(?<!\d)(?:\+\d{1,3}[\s.-])?\d{3,5}[\s.-]?\d{5,8}(?!\d)/g,
    email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  };

  scrub(text: string): string {
    let scrubbed = text;

    for (const [_type, pattern] of Object.entries(this.patterns)) {
      scrubbed = scrubbed.replace(pattern, "[REDACTED]");
    }

    return scrubbed;
  }
}
