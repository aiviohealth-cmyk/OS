import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCodeIdentifier,
  extractRouteHints,
  stripSpecAndParentText,
  extractRootCauseHints,
  checkRootCauseLine,
} from './fe-done-gate-v2.mjs';

test('isCodeIdentifier — identifies code identifiers and rejects plain words', () => {
  assert.equal(isCodeIdentifier('showDatePicker'), true);
  assert.equal(isCodeIdentifier('dirtyFieldCount'), true);
  assert.equal(isCodeIdentifier('handleRemoveLogo'), true);
  assert.equal(isCodeIdentifier('SettingsShell'), true);
  assert.equal(isCodeIdentifier('DatePicker'), true);
  assert.equal(isCodeIdentifier('tenant_id'), true);
  assert.equal(isCodeIdentifier('is_active'), true);

  assert.equal(isCodeIdentifier('phone'), false);
  assert.equal(isCodeIdentifier('mail'), false);
  assert.equal(isCodeIdentifier('image'), false);
  assert.equal(isCodeIdentifier('upload'), false);
  assert.equal(isCodeIdentifier('secondary'), false);
  assert.equal(isCodeIdentifier('ghost'), false);
  assert.equal(isCodeIdentifier('disabled'), false);
  assert.equal(isCodeIdentifier('button'), false);
  assert.equal(isCodeIdentifier('input'), false);

  assert.equal(isCodeIdentifier('in_review'), false);
  assert.equal(isCodeIdentifier('in_progress'), false);
});

test('extractRouteHints — extracts App Router routes and excludes API/system routes', () => {
  const text = `
    Deltas zwischen Mockup und Staging-Stand von /settings/mein-pflegedienst gefunden.
    Siehe auch /klienten und /doku/[patientId]/vitals.
    Ignoriere /api/issues/123 und /GRAAAAAA-14520 und /dev/null.
  `;
  const routes = extractRouteHints(text);
  assert.ok(routes.includes('settings/mein-pflegedienst'));
  assert.ok(routes.includes('klienten'));
  assert.ok(routes.includes('doku/[patientId]/vitals'));
  assert.equal(routes.some((r) => r.startsWith('api')), false);
  assert.equal(routes.some((r) => r.startsWith('GRAAAAAA')), false);
  assert.equal(routes.some((r) => r.startsWith('dev')), false);
});

test('stripSpecAndParentText — strips spec/handoff/quote sections', () => {
  const desc = `
Aktuelle Fehlerursache:
Fix \`criticalErrorHandler\` in settings.

## Spec-Ausschnitt (aus GRAAAAAA-14342)
12. Telefon und E-Mail mit Prefix-Icons \`phone\`/\`mail\`
14. Logo-Bereich mit \`image\`-Icon

> Zitat aus Parent: \`someParentSpec\`

## Betroffene Dateien
- apps/web/src/app/(core)/settings/mein-pflegedienst/page.tsx
  `;

  const stripped = stripSpecAndParentText(desc);
  assert.ok(stripped.includes('criticalErrorHandler'));
  assert.ok(!stripped.includes('phone'));
  assert.ok(!stripped.includes('someParentSpec'));
  assert.ok(stripped.includes('Betroffene Dateien'));
});

test('extractRootCauseHints — GRAAAAAA-14520 case (does not extract phone, mail, image as identifiers)', () => {
  const desc = `
Board-Review vom 2026-09-14 (Kommentar ca9290fd auf GRAAAAAA-14342) hat erneut konkrete Deltas zwischen Mockup/Handoff und dem aktuellen Staging-Stand von /settings/mein-pflegedienst (Settings-Shell + Organisationsdaten-Tab) gefunden.

12. Telefon und E-Mail nebeneinander (1fr/1fr) mit Prefix-Icons \`phone\`/\`mail\`; Umsetzung stapelt sie ohne Icons.
14. Logo-Bereich: kein gestrichelter Dropzone-Rahmen. Mockup: 72×72 Vorschaufläche mit \`image\`-Icon 24px; Buttons „Logo hochladen" (Icon \`upload\`).
  `;

  const hints = extractRootCauseHints(desc, '[FE] Settings-Shell + Organisationsdaten-Tab — Delta-Fix Runde 2');
  assert.deepEqual(hints.identifiers, [], 'No identifiers should be extracted from spec text');
  assert.ok(hints.routes.includes('settings/mein-pflegedienst'));
});

test('checkRootCauseLine — GRAAAAAA-14520 with PR #1966 passes via route matching', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url.includes('/pulls/1966/files')) {
      return {
        ok: true,
        json: async () => [
          {
            filename: 'apps/web/src/app/(core)/settings/mein-pflegedienst/page.tsx',
            patch: '@@ -855,10 +855,8 @@\n- border-dashed\n+ border-none',
          },
        ],
      };
    }
    return originalFetch(url);
  };

  try {
    const desc = `
Board-Review vom 2026-09-14 (Kommentar ca9290fd auf GRAAAAAA-14342) hat erneut konkrete Deltas zwischen Mockup/Handoff und dem aktuellen Staging-Stand von /settings/mein-pflegedienst (Settings-Shell + Organisationsdaten-Tab) gefunden.

12. Telefon und E-Mail nebeneinander (1fr/1fr) mit Prefix-Icons \`phone\`/\`mail\`; Umsetzung stapelt sie ohne Icons.
14. Logo-Bereich: kein gestrichelter Dropzone-Rahmen. Mockup: 72×72 Vorschaufläche mit \`image\`-Icon 24px; Buttons „Logo hochladen" (Icon \`upload\`).
    `;
    const hints = extractRootCauseHints(desc, '[FE] Settings-Shell + Organisationsdaten-Tab — Delta-Fix Runde 2');
    const issue = {
      parentId: '285104cd-ef3e-4592-abe8-9c6d56dda7bc',
      title: '[FE] Settings-Shell + Organisationsdaten-Tab — Delta-Fix Runde 2',
      description: desc,
    };
    const res = await checkRootCauseLine(1966, hints, issue);
    assert.equal(res.pass, true, 'Check 3 should pass for PR 1966');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('checkRootCauseLine — genuine bug report fails on unrelated PR', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (url.includes('/pulls/9999/files')) {
      return {
        ok: true,
        json: async () => [
          {
            filename: 'apps/api/src/modules/billing/invoice.ts',
            patch: '@@ -10,5 +10,6 @@\n+ const unrelated = true;',
          },
        ],
      };
    }
    return originalFetch(url);
  };

  try {
    const desc = 'Fehler auf Zeile 384 in DatePicker.tsx: Funktion `showDatePicker` wirft TypeError.';
    const hints = extractRootCauseHints(desc, 'Fix DatePicker bug');
    const issue = {
      parentId: null,
      title: 'Fix DatePicker bug',
      description: desc,
    };
    const res = await checkRootCauseLine(9999, hints, issue);
    assert.equal(res.pass, false, 'Check 3 should fail when PR touches completely unrelated files');
    assert.ok(res.reason.includes('tauchen im Diff von PR #9999 nicht auf'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
