# Test Design: Epic 7 - Operations, Diagnostics & Deployment

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 7 (Docker deploy, health dashboards, smoke tests, env management, structured logs/diagnostics/alerts).

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: OPS, SEC, PERF

**Coverage Summary:**

- P0 scenarios: 9 (18 hours)
- P1 scenarios: 12 (12 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 35 hours (~4.4 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- | -------- |
| R-701 | OPS | `docker compose up` doesn’t run migrations/health checks consistently, leaving stacks half-initialized. | 2 | 3 | 6 | Add automated smoke script, health gate in CI, and Playwright/E2E deployment validation. | DevOps | Sprint 7 Wk1 |
| R-702 | SEC | Environment management UI leaks secrets or applies wrong scope, exposing API keys. | 2 | 3 | 6 | Require RBAC, mask secrets, audit changes, and cover with API tests. | Backend (Security) | Sprint 7 Wk1 |
| R-703 | OPS | Alerts/logs fail to fire when subsystems degrade, causing undetected outages. | 3 | 2 | 6 | Structured logging with correlation IDs, alert threshold tests, and dashboard status validation. | DevOps | Sprint 7 Wk2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- |
| R-704 | PERF | Smoke tests take too long or hang, blocking deployments and pipelines. | 2 | 2 | 4 | Parallelize tests, enforce timeout + reporting, and cover via CI harness tests. | DevOps |
| R-705 | DATA | Diagnostics actions mutate state without audit trail, causing hidden side effects. | 2 | 2 | 4 | Require confirmation, log actor/time, and include tests verifying log entries. | Backend (Ops API) |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Prob. | Impact | Score | Action |
| ------- | -------- | ----------- | ----- | ------ | ----- | ------ |
| R-706 | OPS | Ops dashboard cards drift from actual service state (stale data), minor annoyance. | 1 | 2 | 2 | Monitor |

### Risk Category Legend

- **OPS**: Operational reliability/observability
- **SEC**: Security/secret handling
- **PERF**: Performance/SLA for ops tooling
- **DATA**: Data integrity/audit

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR23 – Docker deploy & health dashboard | Integration/E2E | R-701 | 3 | DevOps | CI script runs `docker compose up`, verifies migrations, and Playwright taps dashboard health cards. |
| FR24 – Smoke test runner covers NovelBin/TTS/IPA | Integration | R-704 | 2 | QA + DevOps | Ensures smoke CLI runs within SLA and captures artifacts. |
| FR25 – Env management & secrets via RBAC | API/E2E | R-702 | 2 | Backend | Tests create/update/delete env vars with masking + audit log assertions. |
| FR26-28 – Structured logs, diagnostics, alerts with correlationId | E2E | R-703, R-705 | 2 | QA + DevOps | Playwright triggers diagnostics, validates log filters, and ensures alert threshold surfaces on ops console. |

**Total P0**: 9 tests, 18 hours

### P1 (High) - Run on PR to main

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Health dashboard card refresh + restart actions | Component/E2E | R-706 | 2 | Frontend | Verifies card states reflect service restarts and provide quick actions. |
| Smoke test retry/backoff + artifact uploads | Integration | R-704 | 3 | DevOps | Ensures failed smoke runs raise alerts, upload logs, and respect timeouts. |
| Env change audit trail viewer | Component/API | R-702 | 2 | Frontend/Backend | Confirms audit entries show actor/time/diff. |
| Diagnostics job execution + logging | Integration | R-705 | 3 | QA | Triggers re-fetch/TTS tests and validates structured logs. |
| Alert routing (UI/email/webhook) | Integration | R-703 | 2 | DevOps | Simulates subsystem failure to ensure UI + webhook both fire. |

**Total P1**: 12 tests, 12 hours

### P2 (Medium) - Run nightly/weekly

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Long-running docker compose soak (start/stop cycles) | Performance | R-701 | 3 | DevOps | Ensures repeated restarts remain healthy; captures logs. |
| Secrets rotation script validation | Integration | R-702 | 2 | DevOps | CLI script rotates secrets, ensures services reload. |
| Log retention + export scenarios | Integration | R-705 | 3 | Backend | Validates log download features + retention policy. |
| Documentation/runbook accuracy (deploy + ops) | Manual/Script | - | 2 | SM/QA | Script ensures README/runbook commands match actual stack. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Chaos test: kill containers while monitoring alerts | Tooling | 1 | DevOps | Validates self-healing + alerting under failure. |
| Disaster recovery drill (restore from backup) | Manual | 1 | Ops | Walkthrough ensures documentation works. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

- [ ] `docker compose up` + migrations verification (script) – 2 min  
- [ ] Smoke runner for NovelBin/TTS/IPA (CLI) – 2 min  
- [ ] Env secret update via ops UI blocked for unauthorized user (Playwright) – 1 min

### P0 Tests (<10 min)

Grouped: deploy/health, smoke runner, env management, logs/alerts.

### P1 Tests (<30 min)

Grouped: dashboard refresh, smoke retry, audit viewer, diagnostics jobs, alert routing.

### P2/P3 Tests (<60 min)

Grouped: compose soak, secret rotation, log retention, documentation checks, chaos/DR drills.

---

## Resource Estimates

| Priority | Count | Hours/Test | Total Hours |
| -------- | ----- | ---------- | ----------- |
| P0 | 9 | 2.0 | 18 |
| P1 | 12 | 1.0 | 12 |
| P2 | 10 | 0.5 | 5 |
| P3 | 2 | 0.25 | 0.5 |
| **Total** | **33** | **-** | **35.5 (~4.4 days)** |

### Prerequisites

- Docker Compose stack with health endpoints + sample data
- Smoke test harness (NovelBin, TTS, IPA)
- Ops console fixtures (sample logs, secrets, metrics)
- Playwright automation account for admin/support roles
- Alerting integrations (webhook/email) accessible in staging

---

## Quality Gate Criteria

- **P0 pass rate**: 100%
- **P1 pass rate**: ≥95%
- **P2/P3 pass rate**: ≥90%
- High-risk mitigations closed or waived with approval

### Coverage Targets

- Deployment & health checks: ≥85%
- Smoke runner & diagnostics: ≥80%
- Env/secrets management: ≥80%
- Structured logs + alerts: ≥75%

### Non-Negotiable Requirements

- [ ] `docker compose up` path fully automated with health gates.  
- [ ] Smoke tests cover NovelBin/TTS/IPA and report results to ops console.  
- [ ] Secret updates require admin, mask values, and audit logs exist.  
- [ ] Alerts fire within 5 minutes when TTS/IPA error rates exceed thresholds.

---

## Mitigation Plans

### R-701: Deployment drifts / migrations skipped
- **Strategy:** CI/CD run `compose up` smoke; health dashboard requires green status before marking deploy done.
- **Owner:** DevOps
- **Verification:** Integration/Playwright suites pass; soak test green.

### R-702: Secret leakage via env management
- **Strategy:** RBAC guard, server-side masking, audit log per change, nightly rotation test.
- **Owner:** Backend (Security)
- **Verification:** API/E2E tests confirm unauthorized access denied and audits written.

### R-703: Alert/log blindness
- **Strategy:** Correlation IDs, threshold tests, webhook/email integration validated regularly.
- **Owner:** DevOps
- **Verification:** Alert routing tests and ops dashboard card specs pass.

---

## Assumptions and Dependencies

**Assumptions**
1. Ops console + CI infrastructure exist to run smoke/health checks.  
2. Email/webhook alert channels available in staging.  
3. Docker environment for testing matches production compose stack.

**Dependencies**
1. Prior epics delivered NovelBin/TTS/IPA routes so smoke tests have endpoints.  
2. Logging/monitoring stack (Winston + dashboards) already integrated.  
3. Security workflow (Epic 8) provides RBAC roles for admin/support.

**Risks to Plan**
- Cloud provider or home server lacks resources → mitigate via resource guards + fallback instructions.

---

## Approval

- [ ] Product Manager: __________ Date: __________  
- [ ] Tech Lead: __________ Date: __________  
- [ ] QA Lead: __________ Date: __________

**Comments:** ________________________________________

---

## Appendix

**Knowledge Base References:** `risk-governance.md`, `probability-impact.md`, `test-levels-framework.md`, `test-priorities-matrix.md`  
**Related Documents:** docs/prd.md, docs/epics.md#epic-7-operations-diagnostics--deployment, docs/architecture-webapp.md, docs/architecture.md

---

**Generated by**: BMad TEA Agent – Test Architect Module (v4.0)
