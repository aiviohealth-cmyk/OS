# Email Client Testing Checklist — Hessen Compliance

**Parent Issue:** GRAAAAAA-379  
**Templates:** `day-3-compliance-update.html`, `day-7-abrechnungsfehler-kosten.html`  
**Date:** 2026-05-12

---

## Pre-Flight: Template Validation

Before testing in email clients, validate:

- [ ] All `{{PLACEHOLDER}}` tokens are documented (see README.md)
- [ ] No `{{PLACEHOLDER}}` tokens remain unprocessed in test sends
- [ ] All links have UTM parameters (check with regex: `utm_source=email&utm_medium=activation&utm_campaign=hessen-compliance`)
- [ ] Unsubscribe token is a valid JWT format (test with `jwt.io`)
- [ ] Logo URL resolves: `https://aivio.health/brand/logo.png`

---

## Desktop Email Client Testing

### Outlook 2019/365 (Windows)

| Test                                     | day-3 | day-7 | Notes                       |
| ---------------------------------------- | ----- | ----- | --------------------------- |
| Layout renders without horizontal scroll | ☐     | ☐     | Table-based layout critical |
| VML background on `<head>` displays      | ☐     | ☐     | Check hero section          |
| All links clickable and correct          | ☐     | ☐     | Verify UTM params           |
| Unsubscribe link present in footer       | ☐     | ☐     | DSGVO requirement           |
| Images load (no broken image icons)      | ☐     | ☐     | Check CDN access            |
| Font fallback to Arial works             | ☐     | ☐     | Compare to design spec      |
| No text overflow or clipping             | ☐     | ☐     | Check CTA buttons           |

### Outlook.com (Web)

| Test                                  | day-3 | day-7 | Notes                 |
| ------------------------------------- | ----- | ----- | --------------------- |
| Layout width correct (max 600px)      | ☐     | ☐     | Centered in viewport  |
| All CSS inline (no external styles)   | ☐     | ☐     | Inspect element       |
| CTA buttons render with correct color | ☐     | ☐     | Aivio blue: `#0055D4` |
| Footer links visible and spaced       | ☐     | ☐     | Min 44px touch target |

### Apple Mail (macOS)

| Test                       | day-3 | day-7 | Notes                          |
| -------------------------- | ----- | ----- | ------------------------------ |
| HiDPI/Retina images sharp  | ☐     | ☐     | Logo should be crisp           |
| Dark mode compatibility    | ☐     | ☐     | Check text contrast            |
| All links functional       | ☐     | ☐     | Including mailto: on day-7     |
| Unsubscribe header present | ☐     | ☐     | Apple shows native unsubscribe |

---

## Mobile Email Client Testing

### Gmail App (iOS)

| Test                       | day-3 | day-7 | Notes                  |
| -------------------------- | ----- | ----- | ---------------------- |
| Touch targets ≥ 44px       | ☐     | ☐     | WCAG 2.2 AA            |
| No horizontal scroll       | ☐     | ☐     | Viewport meta correct  |
| Text readable without zoom | ☐     | ☐     | Min 14px font          |
| CTA easy to tap with thumb | ☐     | ☐     | Spacing around buttons |
| Footer links accessible    | ☐     | ☐     | Not too close together |

### Gmail App (Android)

| Test                            | day-3 | day-7 | Notes                              |
| ------------------------------- | ----- | ----- | ---------------------------------- |
| Layout matches iOS version      | ☐     | ☐     | Cross-platform check               |
| Images load on cellular         | ☐     | ☐     | Check image size < 200KB           |
| All links open in correct app   | ☐     | ☐     | http → browser, mailto → email app |
| Dark mode (if enabled) readable | ☐     | ☐     | Check contrast ratios              |

### Apple Mail (iOS)

| Test                            | day-3 | day-7 | Notes                        |
| ------------------------------- | ----- | ----- | ---------------------------- |
| Native unsubscribe banner shows | ☐     | ☐     | iOS 15+ feature              |
| Logo displays at correct size   | ☐     | ☐     | Not pixelated, not oversized |
| CTA color matches brand         | ☐     | ☐     | `#0055D4`                    |
| Footer text not truncated       | ☐     | ☐     | Company info complete        |

### Samsung Email

| Test                           | day-3 | day-7 | Notes                   |
| ------------------------------ | ----- | ----- | ----------------------- |
| Table layout renders correctly | ☐     | ☐     | Samsung-specific quirks |
| Links have correct tap targets | ☐     | ☐     | Min 44x44px             |
| Fonts readable                 | ☐     | ☐     | Default font check      |

---

## Webmail Testing

### Gmail (Web, Chrome)

| Test                            | day-3 | day-7 | Notes                       |
| ------------------------------- | ----- | ----- | --------------------------- |
| No clipping or overflow         | ☐     | ☐     | Check at 100% and 125% zoom |
| All links functional            | ☐     | ☐     | Including privacy policy    |
| Images load (no proxy blocking) | ☐     | ☐     | Gmail image proxy           |
| Footer links visible            | ☐     | ☐     | DSGVO requirement           |

### Outlook.com (Web, Edge)

| Test                      | day-3 | day-7 | Notes                   |
| ------------------------- | ----- | ----- | ----------------------- |
| Layout centered correctly | ☐     | ☐     | Max-width 600px         |
| CTA buttons render        | ☐     | ☐     | Background color + text |
| Unsubscribe link present  | ☐     | ☐     | Legal requirement       |

### Yahoo Mail (Web)

| Test                | day-3 | day-7 | Notes                     |
| ------------------- | ----- | ----- | ------------------------- |
| All content visible | ☐     | ☐     | No hidden sections        |
| Links functional    | ☐     | ☐     | Test each UTM-tagged link |
| Footer complete     | ☐     | ☐     | Impressum + Datenschutz   |

---

## Functional Testing

### Link Validation

| Link Type              | day-3 | day-7 | Target URL Pattern                                                                        |
| ---------------------- | ----- | ----- | ----------------------------------------------------------------------------------------- |
| Logo                   | ☐     | ☐     | `https://aivio.health/?utm_source=...`                                                    |
| Primary CTA            | ☐     | ☐     | `https://aivio.health/hessen/aktivieren?utm_content=cta-primary-day{N}&ref={{TENANT_ID}}` |
| Demo CTA (day-3 only)  | ☐     | ☐     | `https://aivio.health/demo?utm_content=cta-demo-day3`                                     |
| Email preferences      | ☐     | ☐     | `https://aivio.health/einstellungen/email`                                                |
| Privacy policy         | ☐     | ☐     | `https://aivio.health/datenschutz`                                                        |
| Imprint                | ☐     | ☐     | `https://aivio.health/impressum`                                                          |
| Unsubscribe            | ☐     | ☐     | `https://aivio.health/abmelden?token={{UNSUBSCRIBE_TOKEN}}`                               |
| Support mailto (day-7) | ☐     | ☐     | `mailto:support@aivio.health`                                                             |

**UTM Parameter Checklist:**

- [ ] `utm_source=email` on all links
- [ ] `utm_medium=activation` on all links
- [ ] `utm_campaign=hessen-compliance` on all links
- [ ] `utm_content={unique-id}` unique per link
- [ ] `ref={{TENANT_ID}}` on activation links

### Image Testing

| Image               | Test                                          | Status |
| ------------------- | --------------------------------------------- | ------ |
| Logo                | Loads, correct aspect ratio, alt text "Aivio" | ☐      |
| Hero image (if any) | Loads, < 200KB, alt text present              | ☐      |
| Icons               | SVG or PNG with transparency                  | ☐      |

**Alt Text Verification:**

- [ ] Logo has `alt="Aivio"`
- [ ] All decorative images have `alt=""` (empty for accessibility)
- [ ] No broken image icons in offline mode

---

## DSGVO / Legal Compliance

| Requirement                 | day-3 | day-7 | Verification                 |
| --------------------------- | ----- | ----- | ---------------------------- |
| Unsubscribe link present    | ☐     | ☐     | Visible in footer            |
| Unsubscribe link functional | ☐     | ☐     | Test with valid token        |
| Privacy policy linked       | ☐     | ☐     | Correct URL                  |
| Imprint linked              | ☐     | ☐     | Correct URL                  |
| Email preferences link      | ☐     | ☐     | Correct URL                  |
| Recipient email in footer   | ☐     | ☐     | `{{EMAIL_ADDRESS}}` renders  |
| Company info complete       | ☐     | ☐     | Aivio Health GmbH, Frankfurt |
| Legal basis stated          | ☐     | ☐     | Art. 6 Abs. 1 lit. a DSGVO   |
| No hidden tracking pixels   | ☐     | ☐     | Inspect HTML source          |

---

## Accessibility (WCAG 2.2 AA)

| Check                              | day-3 | day-7 | Notes                    |
| ---------------------------------- | ----- | ----- | ------------------------ |
| Color contrast ≥ 4.5:1 (text)      | ☐     | ☐     | Use contrast checker     |
| Color contrast ≥ 3:1 (UI elements) | ☐     | ☐     | Buttons, links           |
| Touch targets ≥ 44px               | ☐     | ☐     | All interactive elements |
| Link text descriptive              | ☐     | ☐     | No "click here"          |
| Alt text on all images             | ☐     | ☐     | Except decorative        |
| Reading order logical              | ☐     | ☐     | Tab order in Outlook     |
| Font size ≥ 14px                   | ☐     | ☐     | Body text                |

---

## Performance

| Metric                | Target  | day-3 | day-7 | Tool              |
| --------------------- | ------- | ----- | ----- | ----------------- |
| Total HTML size       | < 100KB | ☐     | ☐     | File size         |
| Total image size      | < 200KB | ☐     | ☐     | Sum of all images |
| Load time (3G)        | < 3s    | ☐     | ☐     | WebPageTest       |
| Render time (Outlook) | < 1s    | ☐     | ☐     | Manual timing     |

---

## Seed List Testing

Before production send, test with seed list:

- [ ] `outlook-test@aivio.health` (Outlook 2019)
- [ ] `gmail-test@aivio.health` (Gmail web + app)
- [ ] `ios-test@aivio.health` (Apple Mail iOS)
- [ ] `android-test@aivio.health` (Gmail Android)
- [ ] `yahoo-test@aivio.health` (Yahoo Mail)
- [ ] Physical devices: at least 1 iOS + 1 Android

---

## ESP-Specific Checks

### Trigger Configuration

| Check                                            | Status |
| ------------------------------------------------ | ------ |
| Day 0: Activation confirmed (no email)           | ☐      |
| Day 3: day-3-compliance-update.html sends        | ☐      |
| Day 7: day-7-abrechnungsfehler-kosten.html sends | ☐      |
| Suppression: hessen-active tag prevents send     | ☐      |
| Suppression: global opt-out respected            | ☐      |
| Suppression: unsubscribe respected               | ☐      |

### Suppression Rules

- [ ] Contacts with tag `hessen-active` do NOT receive day-7
- [ ] Contacts with global `marketing_opt_out` do NOT receive any
- [ ] Unsubscribed contacts excluded
- [ ] Bounced emails excluded from sequence

---

## Sign-off

| Role                           | Name | Date | Signature |
| ------------------------------ | ---- | ---- | --------- |
| Frontend Engineer              |      |      |           |
| UX Designer                    |      |      |           |
| Legal/Compliance               |      |      |           |
| CTO (if architectural changes) |      |      |           |

**Production Ready:** ☐ Yes ☐ No  
**Blockers:** (if any)  
**Date Approved:**

---

## Test Results Summary

| Client             | day-3 Pass | day-7 Pass | Issues |
| ------------------ | ---------- | ---------- | ------ |
| Outlook 2019       | ☐          | ☐          |        |
| Outlook 365        | ☐          | ☐          |        |
| Outlook.com        | ☐          | ☐          |        |
| Gmail (Web)        | ☐          | ☐          |        |
| Gmail (iOS)        | ☐          | ☐          |        |
| Gmail (Android)    | ☐          | ☐          |        |
| Apple Mail (macOS) | ☐          | ☐          |        |
| Apple Mail (iOS)   | ☐          | ☐          |        |
| Samsung Email      | ☐          | ☐          |        |
| Yahoo Mail         | ☐          | ☐          |        |

**Overall Status:** ☐ All Pass ☐ Issues Found (see above)
