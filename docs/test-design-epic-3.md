# Test Design: Epic 3 - Personal Library & Preferences

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 3

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: DATA, SEC, OPS

**Coverage Summary:**

- P0 scenarios: 8 (16 hours)
- P1 scenarios: 13 (13 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 34 hours (~4.3 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- | -------- |
| R-201 | DATA | Library writes are not idempotent, creating duplicate/out-of-sync book entries across devices. | 2 | 3 | 6 | Add unique constraints on `userId+bookId`, enforce upsert semantics, and cover via API/idempotency tests. | Backend (Library) | Sprint 3 Week 1 |
| R-202 | SEC | Export/import leaks another user’s data or bypasses auth, exposing personal libraries and preferences. | 2 | 3 | 6 | Sign export bundles, require JWT checks on imports, sanitize payloads, and run security-oriented integration specs. | Backend (Security) | Sprint 3 Week 1 |
| R-203 | OPS | Export jobs block worker or exceed resource limits, starving other features and causing Compose instability. | 3 | 2 | 6 | Offload exports to BullMQ with size/time guards, add progress reporting, and test throttling/backpressure. | DevOps | Sprint 3 Week 2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- |
| R-204 | BUS | Preferences drift from TTS/IPA defaults, leaving readers confused when voice settings fail to persist. | 2 | 2 | 4 | Add shared schema validation + UI regression tests verifying defaults + overrides. | Frontend |
| R-205 | TECH | Import schema mismatches cause silent truncation or corruption of annotations/notes. | 2 | 2 | 4 | Validate payloads with shared Zod schemas; fail loudly with actionable errors; cover via contract tests. | Backend |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ------ |
| R-206 | OPS | Admin telemetry doesn’t track export/import volume, affecting capacity planning. | 1 | 2 | 2 | Monitor |

### Risk Category Legend

- **TECH**: Technical/Architecture
- **SEC**: Security
- **PERF**: Performance
- **DATA**: Data Integrity
- **BUS**: Business Impact
- **OPS**: Operations

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

**Criteria**: Blocks core journey + High risk (≥6) + No workaround

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR16 – Save books idempotently into personal library | API | R-201 | 3 | QA | Supertest verifies upsert semantics, duplicate prevention, and error handling. |
| FR17 – Manage entries (edit/remove) syncs across devices | E2E | R-201 | 2 | QA | Playwright scenario editing notes/tags on device A and verifying device B reflects change within SLA. |
| FR18 – Persist TTS/IPA preferences + apply defaults | Integration | R-204 | 2 | Backend + Frontend | Contract test ensures API + UI share schema; e2e ensures preferences auto-apply. |
| FR19 – Export bundles scoped to authenticated user | Integration | R-202 | 1 | Backend | Security-focused test asserting JWT scope and signed payload. |

**Total P0**: 8 tests, 16 hours

### P1 (High) - Run on PR to main

**Criteria**: Important features + Medium risk (3-4) + Common workflows

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Import schema validation + conflict resolution | API | R-205 | 3 | QA | Tests covering valid import, malformed payload, and conflict merges. |
| Export job throttling/backpressure | Integration | R-203 | 2 | DevOps | Simulate large library to ensure worker enforces chunking/timeouts. |
| Preferences UI fallback + editing flows | Component/E2E | R-204 | 3 | Frontend | Zustand + component tests ensuring toggles persist and degrade gracefully offline. |
| Library list filtering/sorting accuracy | E2E | R-201 | 3 | QA | Multi-book scenario verifying filters don’t regress after updates. |
| Ops telemetry API for export/import stats | Integration | R-206 | 2 | DevOps | Asserts metrics endpoint logs counts + correlation IDs. |

**Total P1**: 13 tests, 13 hours

### P2 (Medium) - Run nightly/weekly

**Criteria**: Secondary features + Low risk (1-2) + Edge cases

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Large library pagination stress | Performance/API | R-203 | 3 | QA | k6 or Supertest loops ensure API handles 500+ books without regressions. |
| Manual annotation formatting + markdown rendering | Component | R-205 | 3 | Frontend | Snapshot tests around note markdown/HTML sanitization. |
| Admin telemetry dashboards (import/export trends) | Component | R-206 | 2 | Frontend | Verifies charts render + empty state copy. |
| CLI/export tooling docs validation | Manual/Script | - | 2 | SM/QA | Script to ensure README/export instructions stay accurate. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

**Criteria**: Nice-to-have + Exploratory + Performance benchmarks

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Security fuzzing for import payloads | Tooling | 1 | Security | Run when dependencies change; uses Zod-based fuzzer. |
| UX exploratory: bulk editing + tagging flows | Manual | 1 | UX + QA | Checklist verifying tag colors/icons align with spec. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

**Purpose**: Fast feedback, catch build-breaking issues

- [ ] Add book to library and ensure duplicates blocked (Supertest) – 60s
- [ ] Preferences toggle persists + applies on reload (Playwright) – 90s
- [ ] Export endpoint rejects unauthorized access (Supertest) – 60s

**Total**: 3 scenarios

### P0 Tests (<10 min)

**Purpose**: Critical path validation

- [ ] Library upsert + cross-device sync (API/E2E)
- [ ] Preferences persistence + defaults (Integration/E2E)
- [ ] Export security guardrails (Integration)

**Total**: 3 grouped scenario buckets (8 specs)

### P1 Tests (<30 min)

- [ ] Import validation + conflict resolution (API)
- [ ] Export throttling + telemetry (Integration)
- [ ] Preferences UI fallback + filter/sort regressions (Component/E2E)
- [ ] Ops metrics endpoint (Integration)

**Total**: 4 grouped buckets (13 specs)

### P2/P3 Tests (<60 min)

- [ ] Large library pagination + annotations (Performance/Component)
- [ ] Telemetry dashboards + documentation checks (Component/Manual)
- [ ] Security fuzzing + UX exploratory (On-demand)

**Total**: 4 grouped buckets (12 specs)

---

## Resource Estimates

### Test Development Effort

| Priority | Count | Hours/Test | Total Hours | Notes |
| -------- | ----- | ---------- | ----------- | ----- |
| P0 | 8 | 2.0 | 16 | Includes multi-device Playwright flows + security harness. |
| P1 | 13 | 1.0 | 13 | Mix of API, component, and ops telemetry specs. |
| P2 | 10 | 0.5 | 5 | Stress + component snapshots run nightly. |
| P3 | 2 | 0.25 | 0.5 | Security fuzzing + UX tour. |
| **Total** | **33** | **-** | **34.5** | **~4.3 days of effort** (rounded to 34 hours for planning). |

### Prerequisites

**Test Data:**

- Mongo fixtures for multi-book libraries, notes, tags, and preferences.
- Export/import JSON templates (valid, malformed, malicious) alongside signature fixtures.
- Mock BullMQ queue + Redis state for export job throttling.

**Tooling:**

- Supertest/Nock suites for API/ops endpoints.
- Playwright 1.57 multi-context runs for dual-device synchronization.
- Vitest + React Testing Library for preference components + Zustand stores.
- k6 or artillery for pagination stress tests.

**Environment:**

- Docker Compose with reader-api, worker, Redis, Mongo, and ops console enabled.
- `.env.test` containing export queue thresholds + signing keys.
- GitHub Actions stages: P0/P1 on PR, P2 nightly, P3 security fuzz weekly.

---

## Quality Gate Criteria

- **P0 pass rate**: 100%
- **P1 pass rate**: ≥95%
- **P2/P3 pass rate**: ≥90%
- **High-risk mitigations**: Completed or waived with approval

### Coverage Targets

- Library CRUD + sync: ≥85% automated coverage
- Preferences storage + UI: ≥80%
- Import/export endpoints: ≥80% including security tests
- Ops telemetry + dashboards: ≥70% component/API coverage

### Non-Negotiable Requirements

- [ ] Duplicate library entries impossible (confirmed via API suite)
- [ ] Export jobs scoped + signed per user
- [ ] Import rejects schema violations with actionable errors
- [ ] Preferences auto-apply within 300 ms on load in Playwright spec

---

## Mitigation Plans

### R-201: Library duplication/corruption (Score: 6)

**Mitigation Strategy:** Enforce DB unique index, implement atomic upsert endpoints, add regression tests for concurrent create/edit/delete, and surface conflicts through metrics.  
**Owner:** Backend (Library)  
**Timeline:** Sprint 3 Week 1  
**Status:** Planned  
**Verification:** API + Playwright suites must pass concurrency scenarios.

### R-202: Export/import leakage (Score: 6)

**Mitigation Strategy:** Tie exports to JWT subject, encrypt/sign bundles, scrub sensitive fields before export/import, and add integration tests for privilege escalation attempts.  
**Owner:** Backend (Security)  
**Timeline:** Sprint 3 Week 1  
**Status:** Planned  
**Verification:** Security tests confirm unauthorized tokens rejected; exports contain only requester data.

### R-203: Export job starvation (Score: 6)

**Mitigation Strategy:** Move exports to dedicated queue with concurrency limits, add kill switch for oversized jobs, and instrument ops dashboard to alert when thresholds hit.  
**Owner:** DevOps  
**Timeline:** Sprint 3 Week 2  
**Status:** Planned  
**Verification:** Integration tests validate queue behavior; ops metrics show job duration + throttle state.

---

## Assumptions and Dependencies

### Assumptions

1. Shared data contracts (Zod schemas) for library entries, notes, and preferences are finalized before automation starts.  
2. BullMQ/Redis infrastructure from previous epics is stable for export jobs.  
3. Ops dashboard routes exist to surface export/import metrics for QA assertions.

### Dependencies

1. Epic 1 ingestion + Epic 2 reader shell completed so library/bookmark APIs and UI containers exist.  
2. Security middleware (JWT/RBAC) from Epic 8 baseline so export/import endpoints already require auth.  
3. DevOps instrumentation to capture job metrics must be in place to satisfy OPS tests.

### Risks to Plan

- **Risk:** Import schema evolves mid-sprint causing test flakiness.  
  - **Contingency:** Version schemas; allow tests to target latest via shared contract library.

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

- `risk-governance.md`
- `probability-impact.md`
- `test-levels-framework.md`
- `test-priorities-matrix.md`

### Related Documents

- PRD: docs/prd.md  
- Epic: docs/epics.md#epic-3-personal-library--preferences  
- Architecture: docs/architecture-webapp.md  
- Tech Spec: docs/architecture.md

---

**Generated by**: BMad TEA Agent - Test Architect Module  
**Workflow**: `.bmad/bmm/workflows/testarch/test-design`  
**Version**: 4.0 (BMad v6)
