# Test Design: Epic 5 - IPA Intelligence & Pronunciation

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 5

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: DATA, SEC, BUS

**Coverage Summary:**

- P0 scenarios: 8 (16 hours)
- P1 scenarios: 12 (12 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 33 hours (~4.1 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- | -------- |
| R-401 | DATA | IPA overlay displays incorrect phonemes due to dictionary drift, leading to mistrust in pronunciation guidance. | 2 | 3 | 6 | Version dictionaries, add contract tests vs. golden corpus, and fall back gracefully when accuracy < threshold. | Backend (IPA) | Sprint 5 Wk1 |
| R-402 | SEC | Admin dictionary imports allow script injection or malicious IPA overrides, exposing readers to arbitrary audio. | 2 | 3 | 6 | Validate/import via shared schema, sanitize IPA markup, and restrict ops endpoints with RBAC + audit logs. | Backend (Security) | Sprint 5 Wk1 |
| R-403 | BUS | IPA playback snippets lag or interfere with main TTS, breaking “natural pronunciation while reading” requirement. | 3 | 2 | 6 | Run concurrency/load tests, isolate snippet playback channel, and add UI feedback when snippet active. | Frontend + Backend | Sprint 5 Wk2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- |
| R-404 | PERF | IPA overlay rendering causes layout jank on long chapters (mobile) degrading WCAG compliance. | 2 | 2 | 4 | Add virtualized rendering tests, measure CLS, and cover via Playwright multi-breakpoint suite. | Frontend |
| R-405 | OPS | Dictionary sync jobs fail silently; admins don’t see stale entries. | 2 | 2 | 4 | Emit metrics/logs for sync runs and provide ops dashboard status card with tests. | DevOps |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Prob. | Impact | Score | Action |
| ------- | -------- | ----------- | ----- | ------ | ----- | ------ |
| R-406 | DATA | Optional user overrides conflict, causing duplicate entries but easy manual cleanup. | 1 | 2 | 2 | Monitor |

### Category Legend

- **DATA**: Data integrity/accuracy
- **SEC**: Security
- **BUS**: Business/UX impact
- **PERF**: Performance
- **OPS**: Operational visibility

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR12 – IPA overlay accuracy + opt-in/out | E2E + API | R-401, R-404 | 3 | QA | Playwright verifies overlay toggles + WCAG focus; API contract ensures expected phoneme set per corpus. |
| FR13 – IPA pronunciation snippets playback | Integration/E2E | R-403 | 3 | QA + Backend | Tests snippet vs. main TTS concurrency, ensuring no audio bleed + latency < specified SLA. |
| FR14 – Inject IPA metadata into TTS stream | Integration | R-401, R-403 | 1 | Backend | Validates merged metadata for multi-language phrases. |
| FR15 – Admin dictionary overrides / RBAC-secured | API | R-402 | 1 | Backend | Tests import sanitization, RBAC enforcement, and audit log creation. |

**Total P0**: 8 tests, 16 hours

### P1 (High) - Run on PR to main

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Dictionary versioning + rollback | Integration | R-401 | 3 | Backend | Ensures version tags stored and rollback applies cleanly. |
| Admin import validation (happy/error) | API | R-402 | 3 | Backend | Schema check, malicious payload rejection, and error messaging. |
| IPA overlay responsiveness (mobile/tablet) | E2E | R-404 | 2 | QA | Multi-breakpoint Playwright verifying CLS + focus order. |
| Snippet playback concurrency (queued requests) | Integration | R-403 | 2 | Backend | Ensures snippet queue throttled, main TTS unaffected. |
| Ops dashboard dictionary sync status | Component | R-405 | 2 | Frontend | Validates card states + alert threshold. |

**Total P1**: 12 tests, 12 hours

### P2 (Medium) - Run nightly/weekly

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Large dictionary sync performance (10k entries) | Performance | R-405 | 3 | DevOps | k6 or custom job sim verifying runtime + memory. |
| User override conflict resolution | API | R-406 | 2 | Backend | Ensures duplicates handled gracefully with warnings. |
| Accessibility audits (IPA bubble ARIA) | E2E | R-404 | 3 | QA | Axe checks for overlays, including reduced-motion mode. |
| Documentation/runbook validation (admin workflow) | Manual/Script | - | 2 | SM/QA | Keeps instructions accurate. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Linguist review: multilingual corpus spot-check | Manual | 1 | UX + SME | Human validation of tricky phrases before release. |
| Chaos test: disable IPA service mid-session | Tooling | 1 | DevOps | Ensures fallback messaging + alerting works. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

- [ ] IPA overlay toggle + content accuracy (Playwright) – 90s  
- [ ] IPA snippet playback doesn’t halt main TTS (Integration) – 60s  
- [ ] Dictionary import requires admin + sanitizes payload (API) – 60s

### P0 Tests (<10 min)

Grouped: overlay accuracy, snippet concurrency, metadata injection, RBAC import security.

### P1 Tests (<30 min)

Grouped: dictionary versioning, responsive overlay audits, snippet queue tests, ops sync status.

### P2/P3 Tests (<60 min)

Grouped: dictionary soak, override conflicts, accessibility sweeps, documentation checks, chaos/lab review.

---

## Resource Estimates

| Priority | Count | Hours/Test | Total Hours |
| -------- | ----- | ---------- | ----------- |
| P0 | 8 | 2.0 | 16 |
| P1 | 12 | 1.0 | 12 |
| P2 | 10 | 0.5 | 5 |
| P3 | 2 | 0.25 | 0.5 |
| **Total** | **32** | **-** | **33.5 (~4.1 days)** |

### Prerequisites

- IPA corpora fixtures (baseline + multilingual edge cases)
- Mock dictionary files for valid/malicious imports
- Playwright device emulation + Axe integration
- BullMQ (or worker) harness for snippet queue
- Ops dashboard components + metrics endpoints exposed

---

## Quality Gate Criteria

- **P0 pass rate**: 100%
- **P1 pass rate**: ≥95%
- **P2/P3 pass rate**: ≥90%
- High-risk mitigations completed or waived with approval

### Coverage Targets

- IPA overlay accuracy: ≥85%
- Dictionary import/export: ≥80%
- Snippet playback + concurrency: ≥75%
- Ops telemetry (dictionary sync): ≥70%

### Non-Negotiable Requirements

- [ ] IPA overlay disables/enables instantly with accurate phonemes.  
- [ ] Snippet playback never interrupts main TTS and completes within SLA.  
- [ ] Admin imports sanitized, RBAC enforced, audit logs recorded.  
- [ ] Dictionary sync failures alert ops within defined threshold.

---

## Mitigation Plans

### R-401: IPA accuracy drift (Score: 6)
- **Strategy:** Golden corpus tests, versioned dictionaries, fail-safe fallback to textual hints when confidence low.
- **Owner:** Backend (IPA)
- **Timeline:** Sprint 5 Week 1
- **Verification:** API contract tests vs. corpus; Playwright overlay spec passes.

### R-402: Malicious imports (Score: 6)
- **Strategy:** Strict schema validation, sanitize phoneme markup, RBAC + audit pipeline, daily smoke import test.
- **Owner:** Backend (Security)
- **Timeline:** Sprint 5 Week 1
- **Verification:** Security tests confirm unprivileged access denied; sanitized payload logged.

### R-403: Snippet/main TTS interference (Score: 6)
- **Strategy:** Separate snippet queue, UI feedback state, concurrency/perf tests hitting snippet endpoints under load.
- **Owner:** Frontend + Backend
- **Timeline:** Sprint 5 Week 2
- **Verification:** Integration/E2E suites confirm SLA + UI states match worker events.

---

## Assumptions and Dependencies

**Assumptions**
1. IPA corpus and multilingual samples available for automated verification.  
2. Snippet audio generation reuses TTS infrastructure with configurable mock voice for tests.  
3. Ops dashboard enhancements (status cards, alerts) planned from prior epics.

**Dependencies**
1. Epic 3 preference storage ensures IPA toggle setting persisted.  
2. BullMQ/Redis stack available for snippet queue instrumentation.  
3. Logging/alerting pipeline captures dictionary sync + IPA worker failures.

**Risks to Plan**
- External IPA sources change format mid-sprint → mitigation via schema versioning and recorded fixtures.

---

## Approval

- [ ] Product Manager: __________ Date: __________  
- [ ] Tech Lead: __________ Date: __________  
- [ ] QA Lead: __________ Date: __________

**Comments:** ______________________

---

## Appendix

**Knowledge Base**: `risk-governance.md`, `probability-impact.md`, `test-levels-framework.md`, `test-priorities-matrix.md`  
**Related Docs**: docs/prd.md, docs/epics.md#epic-5-ipa-intelligence--pronunciation, docs/architecture-webapp.md, docs/architecture.md

---

**Generated by**: BMad TEA Agent – Test Architect Module (v4.0)
