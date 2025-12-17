# Test Design: Epic 4 - Adaptive TTS Control Center

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 4

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: PERF, SEC, OPS

**Coverage Summary:**

- P0 scenarios: 9 (18 hours)
- P1 scenarios: 12 (12 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 35 hours (~4.4 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- | -------- |
| R-301 | PERF | TTS queue backlog pushes start/pause latency >300 ms or >3 s audio generation, breaking UX promises. | 3 | 2 | 6 | Add BullMQ concurrency guards, warm cache for presets, and measure SLA via integration/perf tests. | Backend (TTS Worker) | Sprint 4 Week 1 |
| R-302 | SEC | Voice credentials or API keys exposed via ops console or logs, enabling abuse of paid voices. | 2 | 3 | 6 | Require RBAC + secrets redaction, test credential rotation flows, and enforce audit logging. | Backend (Security/Ops) | Sprint 4 Week 1 |
| R-303 | OPS | TTS job failures lack feedback, leaving UI in “playing” state and admins blind to errors. | 2 | 3 | 6 | Emit structured status events, implement WebSocket updates, and cover via E2E + ops telemetry tests. | DevOps + Frontend | Sprint 4 Week 2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- |
| R-304 | BUS | Voice/pitch/speed presets not persisting or mismatching backend, causing inconsistent playback. | 2 | 2 | 4 | Shared schema validation, component + API tests verifying presets apply per user profile. | Frontend + Backend |
| R-305 | DATA | Worker timestamp tracking drifts, causing resume-before-play sync issues. | 2 | 2 | 4 | Ensure checkpoints stored with monotonic clock, cover via integration tests comparing server/client timestamps. | Backend |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ------ |
| R-306 | OPS | Admin voice catalog UI fails to refresh after updates, minor annoyance but fixable manually. | 1 | 2 | 2 | Monitor |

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
| FR8 – Play/pause TTS within SLA with retry handling | E2E + Integration | R-301, R-303 | 3 | QA + Backend | Multi-device Playwright start/pause plus queue-latency integration guard. |
| FR9 – Voice/pitch/speed controls respected server-side | API/E2E | R-304 | 2 | QA | API spec validates payload mapping; UI spec asserts slider updates change metadata. |
| FR10 – Status feedback + error surfacing (UI + ops) | E2E | R-303 | 2 | QA + DevOps | Playwright monitors buffering/playing/error; ops console spec watches alerts/logs. |
| FR11 – Voice catalog/credential rotation secured | Integration | R-302 | 2 | Backend | Tests verify RBAC, secrets redaction, and post-rotation smoke run. |

**Total P0**: 9 tests, 18 hours

### P1 (High) - Run on PR to main

**Criteria**: Important features + Medium risk (3-4) + Common workflows

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Preset persistence + cross-profile defaults | Component/Unit | R-304 | 3 | Frontend | Zustand/Vitest suites verify storage/hydration; Storybook interaction snapshot for sliders. |
| Queue backpressure + worker health metrics | Integration | R-301 | 3 | DevOps | Simulate burst load to ensure BullMQ throttling, metrics, and alerting flows. |
| Timestamp accuracy for resume/play sync | Integration | R-305 | 2 | Backend | Validates checkpoint timing and UI fallback when skew detected. |
| Ops console voice catalog UI | Component/E2E | R-306 | 2 | QA | Ensures add/remove voice flows refresh UI and handle errors. |
| Credential rotation workflow (success/failure) | Integration | R-302 | 2 | Backend | Confirms rotation kicks off smoke tests and emits alerts on failure. |

**Total P1**: 12 tests, 12 hours

### P2 (Medium) - Run nightly/weekly

**Criteria**: Secondary features + Low risk (1-2) + Edge cases

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Long-running TTS soak (15+ min chapters) | Performance | R-301 | 3 | QA | k6/custom harness monitors CPU/memory + SLA for extended runs. |
| Voice preset analytics + telemetry dashboards | Component | R-303 | 3 | Frontend | Validates chart states + empty data handling. |
| Offline/error fallback for controls | Component/E2E | R-304 | 2 | Frontend | UI disables sliders gracefully and surfaces offline toast. |
| Ops documentation + rotation runbook validation | Manual/Script | - | 2 | SM/QA | Script ensures README/runbook instructions stay current. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

**Criteria**: Nice-to-have + Exploratory + Performance benchmarks

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Audio quality comparison across presets | Manual | 1 | UX + QA | Exploratory playback review for tone before release. |
| Chaos test: kill worker mid-job | Tooling | 1 | DevOps | Validates UI + alert handling when worker terminated unexpectedly. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

**Purpose**: Fast feedback, catch build-breaking issues

- [ ] Play/pause cycle updates UI state within 300 ms (Playwright) – 90s
- [ ] Voice preset change reflected in API payload (Supertest) – 60s
- [ ] Ops console credential rotation rejects unauthorized role (Integration) – 60s

**Total**: 3 scenarios

### P0 Tests (<10 min)

- [ ] SLA enforcement + queue latency monitors
- [ ] Voice control persistence and metadata propagation
- [ ] Status feedback + credential security paths

### P1 Tests (<30 min)

- [ ] Preset store + timestamp accuracy suites
- [ ] Queue backpressure metrics coverage
- [ ] Ops console voice catalog + rotation flows

### P2/P3 Tests (<60 min)

- [ ] Soak + chaos tests
- [ ] Telemetry dashboards + documentation checks
- [ ] Audio quality exploratory passes

---

## Resource Estimates

### Test Development Effort

| Priority | Count | Hours/Test | Total Hours | Notes |
| -------- | ----- | ---------- | ----------- | ----- |
| P0 | 9 | 2.0 | 18 | Cross-device Playwright, queue integration, and security rotations. |
| P1 | 12 | 1.0 | 12 | Component/Integration suites for presets, metrics, ops UI. |
| P2 | 10 | 0.5 | 5 | Nightly soak + documentation checks. |
| P3 | 2 | 0.25 | 0.5 | Chaos/audio exploratory runs. |
| **Total** | **33** | **-** | **35.5** | ~35 hours (~4.4 days). |

### Prerequisites

**Test Data:**

- Chapter fixtures covering multiple durations & languages.
- Voice preset JSON fixtures (valid/invalid combos).
- Ops users with admin/support roles and mock credentials for rotation tests.

**Tooling:**

- Playwright 1.57 with WebSocket inspection + audio metadata hooks.
- Supertest/Nock for TTS API payload assertions.
- BullMQ test harness for queue throttling scenarios.
- k6/Lighthouse/perf scripts for SLA checks.

**Environment:**

- Docker Compose running reader-api, reader-ui, tts-worker, Redis, Mongo, ops console.
- `.env.test` capturing mock voice credentials + throttle settings.
- GitHub Actions: P0/P1 on PR, P2 soak nightly, P3 chaos manual/weekly.

---

## Quality Gate Criteria

- **P0 pass rate**: 100%
- **P1 pass rate**: ≥95%
- **P2/P3 pass rate**: ≥90%
- **High-risk mitigations**: Closed or waived with approval

### Coverage Targets

- Playback start/pause flows: ≥85%
- Voice preset + metadata handling: ≥80%
- Queue/metrics/ops observability: ≥75%
- Ops console UI: ≥70%

### Non-Negotiable Requirements

- [ ] UI state updates to play/pause ≤300 ms and audio starts ≤3 s even on cold queue.
- [ ] Credential rotation requires admin role and never leaks secrets.
- [ ] WebSocket status and ops alerts fire for every simulated worker failure.
- [ ] Voice presets persist and apply server-side for next playback.

---

## Mitigation Plans

### R-301: Queue backlog + SLA breach (Score: 6)

**Mitigation Strategy:** Configure BullMQ rate limits, implement warm-up caches, collect SLA telemetry, and run soak/perf suites automatically.  
**Owner:** Backend (TTS Worker)  
**Timeline:** Sprint 4 Week 1  
**Status:** Planned  
**Verification:** Integration/perf tests prove SLA adherence.

### R-302: Credential exposure (Score: 6)

**Mitigation Strategy:** RBAC + secret masking, Docker secrets backing storage, rotation workflow tests, and audit logging.  
**Owner:** Backend (Security/Ops)  
**Timeline:** Sprint 4 Week 1  
**Status:** Planned  
**Verification:** Security suites ensure unauthorized access blocked and logs sanitized.

### R-303: Missing status feedback (Score: 6)

**Mitigation Strategy:** Emit structured lifecycle events, update WebSocket listeners, add ops alert thresholds, and test failure handling end-to-end.  
**Owner:** DevOps + Frontend  
**Timeline:** Sprint 4 Week 2  
**Status:** Planned  
**Verification:** Playwright + ops tests confirm alerts appear during induced errors.

---

## Assumptions and Dependencies

### Assumptions

1. External TTS services or mocks available for automated runs without throttling production keys.  
2. WebSocket infrastructure stable from previous epics.  
3. Ops console already integrated with RBAC/auth flows.

### Dependencies

1. Epic 2/3 preference persistence complete so slider defaults align with stored presets.  
2. Redis/BullMQ stack configured with metrics hooks from Epic 1.  
3. Logging/monitoring pipelines available to capture TTS failures for ops verification.

### Risks to Plan

- **Risk:** Real TTS APIs throttle test runs.  
  - **Contingency:** Use recorded fixtures/mocks for PR suites; run against real API nightly only.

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
- Epic: docs/epics.md#epic-4-adaptive-tts-control-center  
- Architecture: docs/architecture-webapp.md  
- Tech Spec: docs/architecture.md

---

**Generated by**: BMad TEA Agent - Test Architect Module  
**Workflow**: `.bmad/bmm/workflows/testarch/test-design`  
**Version**: 4.0 (BMad v6)
