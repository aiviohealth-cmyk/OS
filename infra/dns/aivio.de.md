# DNS Records — aivio.de

Email authentication records for the `aivio.de` sending domain.
Required before Hessen testing window opens (2026-05-09). Hard deadline: 2026-05-08.

SendGrid domain auth created 2026-05-02 — ID `30784160`. DNS records below must be added in Strato.

Verify with: https://mxtoolbox.com/SuperTool.aspx

---

## Current DNS State (as of 2026-05-02)

| Record                              | Status                 |
| ----------------------------------- | ---------------------- |
| `_dmarc.aivio.de` TXT               | ✅ Exists — `p=reject` |
| SPF on `@`                          | ❌ Missing             |
| DKIM (SendGrid CNAMEs)              | ❌ Missing             |
| SendGrid mail CNAME (`em.aivio.de`) | ❌ Missing             |

**⚠️ With `p=reject` and no SPF/DKIM, every email from @aivio.de is rejected by Gmail/Outlook.**

---

## Records to Add in Strato

### 1. SPF (TXT)

| Field | Value                              |
| ----- | ---------------------------------- |
| Type  | TXT                                |
| Host  | `@`                                |
| Value | `v=spf1 include:sendgrid.net ~all` |
| TTL   | 3600                               |

### 2. SendGrid DKIM + Mail CNAME (3 records — from SendGrid domain auth ID 30784160)

| Type  | Host                     | Points To                                    |
| ----- | ------------------------ | -------------------------------------------- |
| CNAME | `em.aivio.de`            | `u106515172.wl173.sendgrid.net`              |
| CNAME | `s1._domainkey.aivio.de` | `s1.domainkey.u106515172.wl173.sendgrid.net` |
| CNAME | `s2._domainkey.aivio.de` | `s2.domainkey.u106515172.wl173.sendgrid.net` |

TTL: 3600 for all.

### 3. Open Tracking Pixel (optional CNAME)

| Type  | Host             | Points To          |
| ----- | ---------------- | ------------------ |
| CNAME | `track.aivio.de` | `api.aivio.health` |

Required if using `https://track.aivio.de/o/pixel.gif` for open tracking in Hessen emails.

---

## DMARC (already set — do not change yet)

**Record type:** TXT  
**Host:** `_dmarc.aivio.de`  
**Current value:** `p=reject` (confirmed 2026-05-02)

> ⚠️ The current `p=reject` policy will immediately reject all mail until SPF + DKIM CNAMEs above are added and verified by SendGrid. Add all records in Strato first, verify in SendGrid dashboard, then leave DMARC as-is.

**Suggested long-term value after 30-day clean period:**

```
v=DMARC1; p=reject; rua=mailto:dmarc@aivio.health; ruf=mailto:dmarc@aivio.health; sp=reject; adkim=s; aspf=s; pct=100
```

---

## Verification Steps

1. Add all records in Strato (SPF TXT + 3 CNAMEs)
2. Wait 15–60 min for DNS propagation
3. SendGrid dashboard → Settings → Sender Authentication → `aivio.de` → click **Verify**
4. All 3 CNAMEs show green checkmarks → domain is authenticated
5. Run: https://mxtoolbox.com/SuperTool.aspx → SPF check on `aivio.de`, DKIM check with selector `s1`

## Validation Checklist

| Check                        | Tool                 | Expected                                                 |
| ---------------------------- | -------------------- | -------------------------------------------------------- |
| SPF record exists            | MXToolbox SPF        | `spf1 include:sendgrid.net ~all`                         |
| SendGrid CNAME em.aivio.de   | MXToolbox CNAME      | Resolves to `u106515172.wl173.sendgrid.net`              |
| DKIM s1.\_domainkey.aivio.de | MXToolbox DKIM / dig | Resolves to `s1.domainkey.u106515172.wl173.sendgrid.net` |
| DKIM s2.\_domainkey.aivio.de | MXToolbox DKIM / dig | Resolves to `s2.domainkey.u106515172.wl173.sendgrid.net` |
| DMARC record exists          | MXToolbox DMARC      | `p=reject`                                               |
| SendGrid dashboard           | SendGrid UI          | Domain `aivio.de` shows Valid ✅                         |
| Test email passes            | mail-tester.com      | Score ≥ 9/10                                             |

---

## Contact

- Strato DNS access: CEO / board
- SendGrid domain auth: CTO (API key held in agent config)
- DMARC report inbox: `dmarc@aivio.health`
