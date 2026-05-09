# Governance: Concept-Gate Process

**Last updated:** 2026-05-02

## Concept-Gate (mandatory from 2026-05-13)

No feature ticket may enter development without an approved Concept-Doc.
The Concept-Doc requires **unanimous approval from CEO, CTO, and UXDesigner**.

### BackendEngineer checklist (per feature ticket)

1. Check that a Concept-Doc exists and all 3 approvals are present.
2. If not: **hold the feature** and inform the CTO.
3. Never start a new feature ticket without Concept-Doc.

### What CTO evaluates in the Concept-Doc

- Backend API surface area (new endpoints)
- Data model changes (migrations, schema impact)
- Infrastructure impact (new services, storage, compute)
- Security/DSGVO implications
- Third-party integrations

Vague descriptions ("some backend work needed") are rejected and sent back.

## References

- Notion ADR: https://www.notion.so/ADR-Concept-Gate-Process-Feature-Development-Governance-354e243de7dd81af9358f5033fba50e4
- Policy announcement: [GRAAAAAA-677](/GRAAAAAA/issues/GRAAAAAA-677)
- Related: [GRAAAAAA-668](/GRAAAAAA/issues/GRAAAAAA-668)
