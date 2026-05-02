# DNS Records — aivio.de

Email authentication records for the `aivio.de` sending domain.
Required before the voice documentation email sequence goes live (2026-05-19).

Verify with: https://mxtoolbox.com/SuperTool.aspx

---

## SPF

**Record type:** TXT  
**Host:** `@` (aivio.de)  
**Value:**
```
v=spf1 include:<sending-provider-spf-domain> ~all
```

**Notes:**
- Replace `<sending-provider-spf-domain>` with your ESP's SPF include (e.g. `spf.brevo.com` for Brevo, `sendgrid.net` for SendGrid).
- Use `~all` (softfail) now; harden to `-all` after a 14-day DMARC monitoring period shows no legitimate sources are missing.
- Verify: `dig TXT aivio.de` or MXToolbox SPF check.

---

## DKIM

**Record type:** TXT  
**Host:** `email._domainkey.aivio.de`  
**Key size:** 2048-bit RSA  
**Selector:** `email`

**Value template:**
```
v=DKIM1; k=rsa; p=<2048-bit-public-key>
```

**Setup steps:**
1. Generate a 2048-bit DKIM key pair in your ESP dashboard (or via `openssl genrsa -out dkim-private.pem 2048`).
2. Obtain the public key in DNS TXT format from your ESP.
3. Publish the TXT record above with the public key value.
4. Verify: `dig TXT email._domainkey.aivio.de` or MXToolbox DKIM check with selector `email`.

**Notes:**
- The private key must remain in your ESP's custody only — never commit it to this repo.
- Rotate the key annually or immediately if a breach is suspected.

---

## DMARC

**Record type:** TXT  
**Host:** `_dmarc.aivio.de`  
**Value:**
```
v=DMARC1; p=quarantine; rua=mailto:dmarc@aivio.health; ruf=mailto:dmarc@aivio.health; sp=quarantine; adkim=r; aspf=r; pct=100
```

**Policy:** `p=quarantine` — messages failing DMARC are quarantined (spam folder).  
**Aggregate reports:** `rua=mailto:dmarc@aivio.health`

**Migration path:**
1. Start with `p=none` and `rua` only for 2 weeks to collect aggregate reports.
2. Review reports at `dmarc@aivio.health` for sources not covered by SPF/DKIM.
3. Advance to `p=quarantine` once legitimate mail passes cleanly.
4. Long-term target: `p=reject` after 30+ days of clean DMARC reports.

**Verify:** `dig TXT _dmarc.aivio.de` or MXToolbox DMARC check.

---

## Validation Checklist (run before launch)

| Check | Tool | Expected |
|---|---|---|
| SPF record exists | MXToolbox SPF | `spf1 ... ~all` passes |
| SPF includes ESP domain | MXToolbox SPF | No "PermError" or "TempError" |
| DKIM record exists | MXToolbox DKIM | Selector `email` resolves |
| DKIM 2048-bit | `dig TXT email._domainkey.aivio.de` | Key length ≥ 2048 |
| DMARC record exists | MXToolbox DMARC | `p=quarantine` or stronger |
| DMARC reports flowing | `dmarc@aivio.health` inbox | Aggregate XML reports after first send |
| Test email passes | mail-tester.com | Score ≥ 9/10 |

---

## Contact

- DNS provider access: DevOps / infrastructure lead
- ESP DKIM key provisioning: Backend team
- DMARC report inbox: `dmarc@aivio.health` — monitored by DevOps
