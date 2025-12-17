# Test Design: Epic 2 - Immersive Reading Experience

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 2

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: DATA, PERF, BUS

**Coverage Summary:**

- P0 scenarios: 7 (14 hours)
- P1 scenarios: 12 (12 hours)
- P2/P3 scenarios: 14 (6 hours)
- **Total effort**: 32 hours (~4.0 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- | -------- |
| R-101 | DATA | Bookmark/progress payloads race, corrupting saved state so resume jumps to the wrong location. | 2 | 3 | 6 | Use optimistic + server-confirmed checkpoints, add dedupe on `userId+bookId`, and guard writes with versioning tests. | Backend (Reader Sync) | Sprint 2 Week 1 |
| R-102 | PERF | Typography/responsive shell introduces layout shift >200 ms or >0.15 CLS on mobile, breaking WCAG comfort goals. | 3 | 2 | 6 | Implement skeleton + motion-reduced variants, instrument Lighthouse CI, and run multi-breakpoint Playwright visual checks. | Frontend (Reader Shell) | Sprint 2 Week 1 |
| R-103 | BUS | Keyboard navigation + aria labels regress, preventing WCAG AA compliance for controls (playback, bookmarks, IPA). | 2 | 3 | 6 | Add Axe/Playwright audits, enforce Storybook accessibility tests, and block merges when focus order snapshots fail. | Frontend (Accessibility) | Sprint 2 Week 2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- |
| R-104 | TECH | Client/store caching fails to persist typography preferences between sessions, forcing readers to reconfigure. | 2 | 2 | 4 | Zustand store persistence tests + e2e verifying local-storage hydration and API defaults. | Frontend |
| R-105 | OPS | Progress sync metrics missing from dashboards, hindering detection of stuck resume jobs. | 2 | 2 | 4 | Emit structured events when checkpoints save/fail; add integration test hitting `/ops/reader-progress`. | DevOps |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ------ |
| R-106 | BUS | Responsive shell theme packs drift from UX spec (spacing/contrast) on rare breakpoints (>1440px). | 1 | 2 | 2 | Monitor |

### Risk Category Legend

- **TECH**: Technical/Architecture (flaws, integration, scalability)
- **SEC**: Security (access controls, auth, data exposure)
- **PERF**: Performance (SLA violations, degradation, resource limits)
- **DATA**: Data Integrity (loss, corruption, inconsistency)
- **BUS**: Business Impact (UX harm, logic errors, revenue)
- **OPS**: Operations (deployment, config, monitoring)

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

**Criteria**: Blocks core journey + High risk (≥6) + No workaround

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR4/FR7 – Responsive reader shell honors typography + breakpoints | E2E | R-102 | 3 | QA | Playwright runs desktop/mobile viewports verifying WCAG contrast, CLS budget, and saved preferences. |
| FR5 – Bookmark CRUD + cross-device sync | API + E2E | R-101 | 2 | QA + Backend | Supertest asserts `/api/bookmarks` idempotency; Playwright scenario creates/edit/deletes across two sessions. |
| FR6 – Resume card loads correct checkpoint within 1 s | Integration | R-101 | 2 | Backend | Simulated sync worker test ensures scroll offset and chapter ID persist, plus UI toast coverage. |

**Total P0**: 7 tests, 14 hours

### P1 (High) - Run on PR to main

**Criteria**: Important features + Medium risk (3-4) + Common workflows

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Persistent typography store hydration (local storage + API defaults) | Component/Unit | R-104 | 3 | Frontend | Vitest/Zustand store tests plus Storybook interaction test. |
| Accessibility audits (keyboard order, aria labels, focus traps) | E2E | R-103 | 3 | QA | Playwright + Axe check for reader shell + bookmark modal. |
| Progress sync telemetry + ops metrics endpoint | Integration | R-105 | 2 | DevOps | Tests hitting `/ops/reader-progress` and verifying structured logs. |
| Responsive layout on tablet + landscape mobile | Component/E2E | R-102 | 2 | QA | Visual regression/percy snapshots for 768/1024 breakpoints. |
| Continue card fallback when no progress data | Unit/E2E | R-101 | 2 | Frontend | Ensures prompts appear and API 404 handled gracefully. |

**Total P1**: 12 tests, 12 hours

### P2 (Medium) - Run nightly/weekly

**Criteria**: Secondary features + Low risk (1-2) + Edge cases

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Theme pack regression sweeps ( >1440 px + reduced motion ) | Component | R-106 | 3 | Frontend | Tailwind visual specs verifying CSS variables + ARIA. |
| Bookmark import/export mocks (future Epic 3 dependency) | Integration | R-101 | 2 | Backend | Ensures serialization format ready for upcoming stories. |
| Offline/slow-network typography caching | Unit | R-104 | 3 | Frontend | Worker tests confirm fallback fonts + spinner states. |
| Ops dashboard widget for resume success rate | Component | R-105 | 2 | Frontend | Validates chart renders + empty data copy. |

**Total P2**: 10 tests, 5 hours

### P3 (Low) - Run on-demand

**Criteria**: Nice-to-have + Exploratory + Performance benchmarks

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Lighthouse CI accessibility + performance profiles | Tooling | 2 | QA | Run weekly to capture CLS/FID budgets for reader shell. |
| Manual exploratory tour for new typography presets | Manual | 2 | UX + QA | Checklist ensures spec fidelity before release freeze. |

**Total P3**: 4 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

**Purpose**: Fast feedback, catch build-breaking issues

- [ ] Typography control adjustment persists across navigation (Playwright) – 90s
- [ ] Bookmark create/delete via API succeeds (Supertest) – 60s
- [ ] Resume button jumps to last checkpoint (Playwright) – 90s

**Total**: 3 scenarios

### P0 Tests (<10 min)

**Purpose**: Critical path validation

- [ ] Multi-viewport responsive shell with saved settings (E2E)
- [ ] Bookmark CRUD + sync instrumentation (API/E2E)
- [ ] Resume flow latency + accuracy (Integration/E2E)

**Total**: 3 grouped scenario buckets (7 specs)

### P1 Tests (<30 min)

**Purpose**: Important feature coverage

- [ ] Typography store + hydration + fallback (Component/Unit)
- [ ] Accessibility & focus order sweeps (E2E + Axe)
- [ ] Progress telemetry + continue card fallback (Integration/E2E)
- [ ] Breakpoint visual regression runs (Percy/Playwright)

**Total**: 4 grouped scenario buckets (12 specs)

### P2/P3 Tests (<60 min)

**Purpose**: Full regression coverage

- [ ] Theme pack/responsive extremes (Component)
- [ ] Offline typography + caching resilience (Unit)
- [ ] Ops dashboard widget + telemetry exports (Component/Integration)
- [ ] Lighthouse + manual UX tours (On-demand)

**Total**: 4 grouped scenario buckets (14 specs)

---

## Resource Estimates

### Test Development Effort

| Priority | Count | Hours/Test | Total Hours | Notes |
| -------- | ----- | ---------- | ----------- | ----- |
| P0 | 7 | 2.0 | 14 | Cross-device Playwright specs + sync integration harness. |
| P1 | 12 | 1.0 | 12 | Mix of Vitest/Zustand tests, Axe scans, and API checks. |
| P2 | 10 | 0.5 | 5 | Visual regression + worker tests run nightly. |
| P3 | 4 | 0.25 | 1 | Tooling/Manual validations. |
| **Total** | **33** | **-** | **32** | **~4.0 days of effort.** |

### Prerequisites

**Test Data:**

- Seed user fixtures with bookmarks/progress states using Mongo memory-server.
- Chapter HTML snapshots for verifying scroll offsets + typographic controls.
- Percy baseline images for breakpoints (480/768/1024/1440).

**Tooling:**

- Playwright 1.57 with device emulation + Axe runner for accessibility checks.
- Vitest + React Testing Library for Zustand/store + component behavior.
- Percy (or Storybook Chromatic) for visual diffing responsive shells.
- Lighthouse CI scripts integrated into Nx target for CLS/FID budgets.

**Environment:**

- Docker Compose services (reader-ui, reader-api, Mongo, Redis) with WebSocket channel enabled.
- `.env.test` containing breakpoint + theme configuration toggles.
- GitHub Actions workflow stage running P0/P1 suites on pull requests, P2 nightly, P3 weekly.

---

## Quality Gate Criteria

### Pass/Fail Thresholds

- **P0 pass rate**: 100%
- **P1 pass rate**: ≥95%
- **P2/P3 pass rate**: ≥90%
- **High-risk mitigations**: 100% complete or waived with approval

### Coverage Targets

- **Critical reader flows**: ≥85%
- **Accessibility audits**: 100% Axe + keyboard coverage
- **Sync/back-end endpoints**: ≥75% automated coverage
- **Visual regression**: Baselines per breakpoint maintained ≥90% of UI components

### Non-Negotiable Requirements

- [ ] All P0 tests pass
- [ ] Accessibility audits show zero critical Axe violations
- [ ] Resume latency <= 1 s in integration spec
- [ ] Bookmark store exhibits no stale data races in API suite

---

## Mitigation Plans

### R-101: Bookmark/progress corruption (Score: 6)

**Mitigation Strategy:** Introduce version checkpoints, guard write API with optimistic concurrency, replicate race scenarios in integration tests, and expose conflict metrics in logs.  
**Owner:** Backend (Reader Sync)  
**Timeline:** Sprint 2 Week 1  
**Status:** Planned  
**Verification:** API tests confirm conflict handling; Playwright cross-device run validates consistent resume.

### R-102: Responsive shell layout shift (Score: 6)

**Mitigation Strategy:** Adopt container queries + CSS clamp tokens, run Lighthouse CI budgets on every PR, and capture Percy snapshots for each breakpoint plus reduced-motion mode.  
**Owner:** Frontend (Reader Shell)  
**Timeline:** Sprint 2 Week 1  
**Status:** Planned  
**Verification:** Lighthouse CI job must pass budgets; visual diff pipeline stays green.

### R-103: Accessibility regression (Score: 6)

**Mitigation Strategy:** Extend Storybook accessibility addon coverage, add Playwright + Axe gate in CI, include keyboard regression snapshot tests, and document WCAG acceptance criteria in PR checklist.  
**Owner:** Frontend (Accessibility)  
**Timeline:** Sprint 2 Week 2  
**Status:** Planned  
**Verification:** Axe scans show zero critical violations; manual keyboard script passes before release.

---

## Assumptions and Dependencies

### Assumptions

1. UX spec for typography controls + responsive layout (docs/ux-design-specification.md) is finalized and available to QA.  
2. WebSocket/live-sync infrastructure from Epic 1 remains available for progress checkpoints.  
3. Percy/visual diff infrastructure is acceptable for cross-device validation (or Chromatic equivalent).

### Dependencies

1. Story 1.0 Nx workspace + Docker stack must exist so UI + API share contracts for bookmarks.  
2. Progress sync API endpoints operational plus ops telemetry endpoints for ingesting metrics.  
3. Accessibility linting tools (Axe, ESLint plugins) integrated into CI to enforce gates.

### Risks to Plan

- **Risk:** Percy/visual snapshot budget increases execution time beyond nightly window.  
  - **Impact:** Visual regressions delayed.  
  - **Contingency:** Scope snapshots to critical templates + rely on Storybook Chromatic for full-suite runs weekly.

---

## Approval

**Test Design Approved By:**

- [ ] Product Manager: __________________ Date: __________
- [ ] Tech Lead: ________________________ Date: __________
- [ ] QA Lead: __________________________ Date: __________

**Comments:**

---

---

---

## Appendix

### Knowledge Base References

- `risk-governance.md` – Risk classification and governance framework.
- `probability-impact.md` – Probability × impact scoring matrix.
- `test-levels-framework.md` – Guidelines for choosing E2E/API/Component/Unit coverage.
- `test-priorities-matrix.md` – P0–P3 prioritization criteria and execution cadence.

### Related Documents

- PRD: docs/prd.md  
- Epic: docs/epics.md#epic-2-immersive-reading-experience  
- Architecture: docs/architecture-webapp.md  
- Tech Spec: docs/architecture.md

---

**Generated by**: BMad TEA Agent - Test Architect Module  
**Workflow**: `.bmad/bmm/workflows/testarch/test-design`  
**Version**: 4.0 (BMad v6)
