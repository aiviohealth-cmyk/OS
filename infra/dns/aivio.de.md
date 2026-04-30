# DNS Records — aivio.de

Email authentication records for the `aivio.de` sending domain.
Required before the voice documentation email sequence goes live (2026-05-09).

Verify with: https://mxtoolbox.com/SuperTool.aspx

---

## SPF

**Record type:** TXT
**Host:** `@` (aivio.de)
**Value:**
```
v=spf1 include:sendgrid.net ~all
```

**Notes:**
- Allows SendGrid to send email on behalf of aivio.de.
- Use `~all` (softfail) initially; harden to `-all` after 14-day DMARC monitoring shows no legitimate sources are missing.
- Verify: `dig TXT aivio.de` or MXToolbox SPF check.

---

## DKIM

**Record type:** CNAME × 2 (SendGrid generates these in the dashboard)
**Setup steps:**
1. Log into SendGrid → Settings → Sender Authentication → Authenticate a Domain.
2. Enter domain: `aivio.de`.
3. SendGrid provides two CNAME records (s1 + s2 selectors). Publish them as-is:

| Type  | Host                                      | Value                                          |
|-------|-------------------------------------------|------------------------------------------------|
| CNAME | `s1._domainkey.aivio.de`                  | `s1.domainkey.u<id>.wl.sendgrid.net`           |
| CNAME | `s2._domainkey.aivio.de`                  | `s2.domainkey.u<id>.wl.sendgrid.net`           |

Replace `<id>` with the numeric ID shown in the SendGrid dashboard.

4. After publishing, click **Verify** in SendGrid. The domain status turns green.
5. Verify: MXToolbox DKIM check with selector `s1` and domain `aivio.de`.

**Notes:**
- CNAME-based DKIM is managed by SendGrid (key rotation handled automatically).
- Do not commit private keys — they never leave SendGrid.

---

## DMARC

**Record type:** TXT
**Host:** `_dmarc.aivio.de`
**Value:**
```
v=DMARC1; p=quarantine; rua=mailto:dmarc@aivio.health; pct=100;
```

**Rollout plan:**
1. Start with `p=quarantine` to quarantine failing messages without hard rejection.
2. Monitor `rua` reports at `dmarc@aivio.health` for 14 days.
3. If no legitimate sources fail, escalate to `p=reject`.

**Verify:** `dig TXT _dmarc.aivio.de` or MXToolbox DMARC check.

---

## SendGrid SMTP relay for aivio.de

Once domain auth is verified in SendGrid, update the email env vars:

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<sendgrid-api-key>
SMTP_FROM=noreply@aivio.de
```

The `SMTP_FROM` change to `@aivio.de` makes outgoing voice documentation emails
originate from the aivio.de brand domain.

---

## Validation Checklist (run before 2026-05-09)

- [ ] SPF TXT record published for `aivio.de`
- [ ] SendGrid domain authentication completed (CNAME s1 + s2 verified green)
- [ ] DMARC TXT record published for `_dmarc.aivio.de`
- [ ] Test email sent from SendGrid → received without spam flag in Gmail + Outlook
- [ ] MXToolbox all-green for SPF, DKIM, DMARC on `aivio.de`
- [ ] `SMTP_FROM=noreply@aivio.de` set in production env

---

## Tracking Pixel URLs (for FrontendEngineer)

Use these URLs as the `{{OPEN_TRACKING_URL}}` replacement in the voice documentation templates:

| Template           | Tracking URL                                                           |
|--------------------|------------------------------------------------------------------------|
| Day 3 (Hero)       | `https://api.aivio.health/api/v1/email/open?t=voice-day3`             |
| Day 5 (Social Proof) | `https://api.aivio.health/api/v1/email/open?t=voice-day5`           |
| Day 7 (Urgency)    | `https://api.aivio.health/api/v1/email/open?t=voice-day7`             |

The endpoint returns a 1×1 transparent GIF and fires a `voice_activation_email_opened`
event in the analytics pipeline. No token required for the testing window (May 9–16).

---

## Image Hosting URLs (for FrontendEngineer)

Email assets are served as static files from the website public directory:

| Asset                  | URL                                                          |
|------------------------|--------------------------------------------------------------|
| Workflow diagram       | `https://aivio.health/email/voice-workflow-de.png`           |
| Anja avatar (Day 5)    | `https://aivio.health/email/anja-avatar.jpg`                 |

**Action required (board):** Upload the final production images to
`aivio-website/public/email/`. Placeholder SVGs are committed for testing.
Replace before the production send window (2026-05-19).
