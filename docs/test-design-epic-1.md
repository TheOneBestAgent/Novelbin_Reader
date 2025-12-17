# Test Design: Epic 1 - NovelBin Discovery & Ingestion

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 1

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: TECH, DATA, PERF

**Coverage Summary:**

- P0 scenarios: 6 (12 hours)
- P1 scenarios: 10 (10 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 27 hours (~3.4 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- | -------- |
| R-001 | TECH | NovelBin DOM or rate-limit drift breaks scraping, causing search/book requests to fail without cache fallback. | 2 | 3 | 6 | Maintain HTML selector fixtures, add contract tests per endpoint, throttle & cache responses, and alert on spike in 4xx/5xx. | Backend (Ingestion) | Sprint 1 Week 1 |
| R-002 | DATA | Partial/duplicate chapters stored when fetch interrupts mid-stream, corrupting resume positions and IPA counts. | 2 | 3 | 6 | Enforce idempotent writes, validate payloads (word count, nav links) before persistence, and replay queue on failure. | Backend (Content) | Sprint 1 Week 1 |
| R-003 | PERF | Search + ingestion endpoints exceed 2s when caches cold, pushing NovelBin into rate-limiting and degrading UX. | 3 | 2 | 6 | Implement TTL caches, warm popular queries after deploy, instrument latency budgets, and fail fast with friendly UI state. | Backend (Platform) | Sprint 1 Week 2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- |
| R-004 | BUS | Search responses omit metadata (covers/tags) or mis-map authors, reducing trust in discovery UX. | 2 | 2 | 4 | Add contract tests for required fields, snapshot fixtures for regressions, and UI empty state coverage. | QA + Frontend |
| R-005 | OPS | Retry/log instrumentation not wired to ops console, leaving admins blind to NovelBin failures. | 2 | 2 | 4 | Capture structured logs with correlationId, expose ingestion metrics endpoint, and cover via integration specs. | DevOps |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ------ |
| R-006 | BUS | Popular list endpoint returns stale rankings, minor UX annoyance. | 1 | 2 | 2 | Monitor |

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
| FR1 – Search returns metadata + empty state | E2E | R-001 | 2 | QA | Playwright spec hits search UI (happy + empty) with mocked NovelBin responses. |
| FR2 – Book detail ingest exposes canonical metadata | API | R-002 | 2 | QA | Supertest verifies `/api/books/:id` payload, caching headers, and sanitized fields. |
| FR3 – Chapter fetch retry + ops alerting | Integration | R-002 | 2 | Backend | Worker-level spec forces failures, validates retry backlog, and asserts structured log entry. |

**Total P0**: 6 tests, 12 hours

### P1 (High) - Run on PR to main

**Criteria**: Important features + Medium risk (3-4) + Common workflows

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Search caching TTL + pagination correctness | API | R-003 | 3 | QA | Verify TTL invalidation, `page/limit` behavior, and cache-miss latency budgets. |
| Admin ingestion metrics + correlation IDs | Integration | R-005 | 2 | DevOps | Assert `/ops/ingestion` surfaces retries + correlationId propagation through logs. |
| Book metadata normalization (tags/authors/dates) | Unit/Component | R-004 | 3 | QA + Frontend | Parser unit tests with fixtures plus UI mapper snapshot. |
| Rate-limit/backoff UX fallback | E2E | R-003 | 2 | QA | Simulate NovelBin 429 to confirm toast + retry/backoff messaging. |

**Total P1**: 10 tests, 10 hours

### P2 (Medium) - Run nightly/weekly

**Criteria**: Secondary features + Low risk (1-2) + Edge cases

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Nx workspace bootstrap & CLI docs stay valid | Integration | - | 2 | Platform | Scripted check that `nx build/serve` + `docker compose up` succeed post-story 1.0. |
| Popular feed + recommendations | API | R-006 | 2 | QA | Validate `/api/books/popular` payload + caching for curiosity flows. |
| Cache invalidation + warmers | Unit | R-003 | 2 | Backend | Tests for TTL helpers + warm start job. |
| Ops dashboard ingestion status card UI | Component | R-005 | 2 | Frontend | Component test ensures status badges align with metrics payload. |

**Total P2**: 8 tests, 4 hours

### P3 (Low) - Run on-demand

**Criteria**: Nice-to-have + Exploratory + Performance benchmarks

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Search analytics event hooks | Unit | 2 | Frontend | Verify telemetry payload when reader filters/paginates. |
| Documentation validation (README + ops runbook) | Manual | 2 | SM/QA | Checklist ensuring setup steps from Story 1.0 remain accurate each release. |

**Total P3**: 4 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

**Purpose**: Fast feedback, catch build-breaking issues

- [ ] Search happy path returns ≥1 result (Playwright) – 60s
- [ ] `/api/books/:id` responds with sanitized metadata (Supertest) – 45s
- [ ] Chapter fetch fallback displays error card (Playwright) – 90s

**Total**: 3 scenarios

### P0 Tests (<10 min)

**Purpose**: Critical path validation

- [ ] Search + open book + view first chapter (E2E)
- [ ] Chapter retrieval logs retry telemetry (Integration)
- [ ] Admin notified when retries exhausted (Integration)

**Total**: 3 scenarios (aggregating the 6 detailed specs)

### P1 Tests (<30 min)

**Purpose**: Important feature coverage

- [ ] Cache TTL + pagination variations (API)
- [ ] Rate-limit fallback UI (E2E)
- [ ] Metadata normalization suites (Unit/Component)
- [ ] Ops ingestion metrics endpoint (Integration)

**Total**: 4 grouped scenario buckets (10 specs)

### P2/P3 Tests (<60 min)

**Purpose**: Full regression coverage

- [ ] Nx workspace + Docker bootstrap verification (Integration)
- [ ] Popular feed payload + warm cache (API)
- [ ] Ops dashboard card states (Component)
- [ ] Analytics/manual documentation spot-checks (Manual)

**Total**: 4 grouped scenario buckets (12 specs)

---

## Resource Estimates

### Test Development Effort

| Priority | Count | Hours/Test | Total Hours | Notes |
| -------- | ----- | ---------- | ----------- | ----- |
| P0 | 6 | 2.0 | 12 | Includes new Playwright + retry instrumentation specs. |
| P1 | 10 | 1.0 | 10 | Mix of API/Unit tests leveraging existing fixtures. |
| P2 | 8 | 0.5 | 4 | Mostly scripting + component harness updates. |
| P3 | 4 | 0.25 | 1 | Manual/documentation passes. |
| **Total** | **28** | **-** | **27** | **~3.4 days of effort.** |

### Prerequisites

**Test Data:**

- NovelBin HTML fixture pack (search, book, chapter, popular) stored under `tests/fixtures`.
- Mongo memory-server seeding script to persist ingested metadata without hitting production DB.
- Retry log factory producing structured log entries for ops assertions.

**Tooling:**

- Playwright 1.57 with service worker interception to stub NovelBin responses.
- Supertest + nock for API/integration specs, capturing latency metrics.
- Winston log tap or pino-pretty stream for verifying correlationId emissions.

**Environment:**

- Docker Compose stack (API, Mongo, Redis, worker) for integration + E2E layers.
- Local `.env.test` with NovelBin base URL + throttle configuration.
- GitHub Actions jobs configured to run P0/P1 suites on every PR.

---

## Quality Gate Criteria

### Pass/Fail Thresholds

- **P0 pass rate**: 100% (no exceptions)
- **P1 pass rate**: ≥95% (waivers required for failures)
- **P2/P3 pass rate**: ≥90% (informational)
- **High-risk mitigations**: 100% complete or approved waivers

### Coverage Targets

- **Critical paths**: ≥80%
- **Security scenarios**: 100%
- **Business logic**: ≥70%
- **Edge cases**: ≥50%

### Non-Negotiable Requirements

- [ ] All P0 tests pass
- [ ] No high-risk (≥6) items unmitigated
- [ ] Security tests (SEC category) pass 100%
- [ ] Performance targets met (PERF category)

---

## Mitigation Plans

### R-001: NovelBin DOM drift or rate-limit spikes (Score: 6)

**Mitigation Strategy:** Capture baseline HTML snapshots weekly, wire contract tests that fail when selectors change, stub rate-limits to validate fallback messaging, and add cache warmers so live requests stay below threshold.  
**Owner:** Backend (Ingestion)  
**Timeline:** Sprint 1 Week 1  
**Status:** Planned  
**Verification:** Playwright + API suites must pass with recorded fixtures and deliberate 429 injections.

### R-002: Partial/duplicate chapter persistence (Score: 6)

**Mitigation Strategy:** Introduce checksum/word-count validation before commit, enforce idempotent updates keyed by chapter ID + timestamp, and verify retry queue drains to ops logs.  
**Owner:** Backend (Content)  
**Timeline:** Sprint 1 Week 1  
**Status:** Planned  
**Verification:** Integration tests confirm DB snapshot stays clean after retry storms; ops dashboard shows matching retry counts.

### R-003: Search latency/regressions (Score: 6)

**Mitigation Strategy:** Add latency histograms, throttle concurrent requests, pre-warm caches after deploy, and ensure UI fallback states appear under 500 ms when backend is busy.  
**Owner:** Backend (Platform)  
**Timeline:** Sprint 1 Week 2  
**Status:** Planned  
**Verification:** Performance spec asserts P95 < 2 s with cold cache; E2E fallback check passes when forced delay occurs.

---

## Assumptions and Dependencies

### Assumptions

1. NovelBin markup remains stable for at least one sprint so fixtures stay representative.  
2. Docker Compose environment mirrors production enough to measure retries/latency.  
3. Ops dashboard endpoints (ingestion metrics/logs) exist before we finalize automation.

### Dependencies

1. Nx workspace + Story 1.0 scaffolding committed and runnable via CI before new tests land.  
2. Structured logging & metrics endpoints implemented to let tests assert retry visibility.

### Risks to Plan

- **Risk:** NovelBin introduces anti-bot measures mid-sprint.  
  - **Impact:** P0 suites may fail unpredictably; backlog churn.  
  - **Contingency:** Switch to recorded HAR responses + user-provided API proxy until service stabilizes.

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
- `test-levels-framework.md` – Guidance on E2E/API/Component/Unit selection.
- `test-priorities-matrix.md` – P0–P3 prioritization rules and execution cadence.

### Related Documents

- PRD: docs/prd.md  
- Epic: docs/epics.md#epic-1-novelbin-discovery--ingestion  
- Architecture: docs/architecture-webapp.md  
- Tech Spec: docs/architecture.md

---

**Generated by**: BMad TEA Agent - Test Architect Module  
**Workflow**: `.bmad/bmm/workflows/testarch/test-design`  
**Version**: 4.0 (BMad v6)
