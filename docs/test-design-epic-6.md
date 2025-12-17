# Test Design: Epic 6 - Live Sync & Notifications

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design covering live chapter sync, TTS job notifications, and graceful fallback logic.

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: PERF, OPS, BUS

**Coverage Summary:**

- P0 scenarios: 8 (16 hours)
- P1 scenarios: 11 (11 hours)
- P2/P3 scenarios: 12 (5 hours)
- **Total effort**: 32 hours (~4.0 days)

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner | Timeline |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- | -------- |
| R-601 | PERF | WebSocket event latency exceeds 1 s or drops events, causing stale chapter/progress data. | 3 | 2 | 6 | Add SLA monitoring, retry/backoff tests, and fallback polling automatically with QA coverage. | Backend (Realtime) | Sprint 6 Wk1 |
| R-602 | OPS | Notification delivery queue fails silently (TTS job completions never reach UI). | 2 | 3 | 6 | Structured events, queue health metrics, and end-to-end notification Playwright tests. | DevOps + Backend | Sprint 6 Wk1 |
| R-603 | BUS | Fallback logic doesn’t trigger when real-time fails, leaving readers without updates. | 2 | 3 | 6 | Implement hybrid WebSocket/polling detection, test connection drop scenarios, and surface UI messaging. | Frontend | Sprint 6 Wk2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- |
| R-604 | OPS | Notification backlog builds, causing duplicate toasts/emails when connection restored. | 2 | 2 | 4 | Queue dedupe tests, user session replay coverage. | Backend |
| R-605 | DATA | Progress state mismatched across devices after offline session, leading to incorrect resume. | 2 | 2 | 4 | Contract tests verifying version/correlation IDs, fallback UI prompts. | Backend + QA |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Prob. | Impact | Score | Action |
| ------- | -------- | ----------- | ----- | ------ | ----- | ------ |
| R-606 | BUS | Notification UX (toasts/badges) inconsistent on mobile vs desktop, minor confusion. | 1 | 2 | 2 | Monitor |

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR20 – Live sync within 1 s + retry/backoff | E2E + Integration | R-601 | 3 | QA + Backend | Playwright multi-session test verifying event delivery and fallback to polling; integration test monitors SLA metrics. |
| FR21 – TTS completion notifications (UI + offline queue) | Integration/E2E | R-602, R-604 | 3 | QA + Backend | Tests queue health, offline storage, and resume notifications. |
| FR22 – Graceful fallback when realtime fails | E2E | R-603 | 2 | Frontend | Simulate socket drop, ensure polling kicks in, UI informs user, and resumes sockets later. |

**Total P0**: 8 tests, 16 hours

### P1 (High) - Run on PR to main

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Event formats + correlation IDs (contract tests) | Integration | R-601, R-605 | 3 | Backend | Validates payload schema and versioning. |
| Notification dedupe + user preference respect | Integration | R-604 | 2 | Backend | Ensures no duplicate toasts/emails across sessions. |
| Offline progress reconciliation | E2E | R-605 | 3 | QA | Simulates offline reading then reconnection. |
| Multi-device TTS notification routing | Integration/E2E | R-602 | 2 | QA | Tests that only relevant device shows badge/toast. |
| Fallback UI states (toasts/banners) | Component/E2E | R-603, R-606 | 1 | Frontend | Ensures copy consistent on mobile/desktop. |

**Total P1**: 11 tests, 11 hours

### P2 (Medium) - Run nightly/weekly

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| WebSocket soak test (long sessions) | Performance | R-601 | 3 | DevOps | k6/websocket harness verifying throughput for ≥1h. |
| Notification backlog stress test | Integration | R-604 | 2 | Backend | Simulates burst of completions to ensure queue drains. |
| Accessibility audit for toasts/badges | E2E | R-606 | 3 | QA | Axe + keyboard navigation checks. |
| Documentation/runbook for fallback + alerts | Manual/Script | - | 2 | SM/QA | Validates instructions for monitoring. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Chaos test: disable WebSocket server mid-session | Tooling | 1 | DevOps | Ensures fallback + alert triggers. |
| Exploratory UX review for notifications | Manual | 1 | UX + QA | Confirm tone/timing with user personas. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

- [ ] Multi-session Playwright run verifying live sync <1 s – 2 min  
- [ ] TTS completion offline notification test – 2 min  
- [ ] Socket failure fallback to polling – 1 min

### P0 Tests (<10 min)

- Live sync + SLA  
- TTS notification queue health  
- Fallback behavior

### P1 Tests (<30 min)

- Event contract + dedupe  
- Offline reconciliation  
- UI fallback copy

### P2/P3 Tests (<60 min)

- Soak + backlog stress  
- Accessibility + documentation checks  
- Chaos + UX exploratory sessions

---

## Resource Estimates

| Priority | Count | Hours/Test | Total Hours |
| -------- | ----- | ---------- | ----------- |
| P0 | 8 | 2.0 | 16 |
| P1 | 11 | 1.0 | 11 |
| P2 | 10 | 0.5 | 5 |
| P3 | 2 | 0.25 | 0.5 |
| **Total** | **31** | **-** | **32.5 (~4.0 days)** |

### Prerequisites

- WebSocket test harness + k6 scripts for LST/notifications  
- Mock notification queue + offline storage fixtures  
- Playwright automation accounts for multi-device scenarios  
- Monitoring hooks exposing SLA metrics + alert endpoints  
- Documentation in ops console for fallback instructions

---

## Quality Gate Criteria

- **P0 pass rate**: 100%  
- **P1 pass rate**: ≥95%  
- **P2/P3 pass rate**: ≥90%  
- SLA: live events delivered <1 s; fallback triggered within 5 s of socket failure  
- Notifications delivered or queued for offline users within 1 min

### Non-Negotiable Requirements

- [ ] Live sync events reach UI within 1 s, or polling fallback engages automatically.  
- [ ] TTS completion notifications appear for relevant users, even if offline.  
- [ ] Fallback UI messaging visible whenever socket disabled.  
- [ ] Event payloads include correlationId + versioning for audits.

---

## Mitigation Plans

### R-601: Event latency/drops
- SLA monitoring, automated tests for fallback, and instrumentation to detect missed events.

### R-602: Notification queue failures
- Queue health metrics, alert thresholds, and integration tests verifying re-delivery/resume.

### R-603: Fallback not triggered
- Frontend watchdog toggles polling; Playwright regression ensures UX messaging appears.

---

## Assumptions and Dependencies

**Assumptions**
1. WebSocket infrastructure + Redis pub/sub are available in staging.  
2. Notification service can run in test mode without spamming real users.  
3. Ops monitoring (from Epic 7) surfaces SLA metrics for verification.

**Dependencies**
1. Epic 2/3 progress storage ensures resume state accessible.  
2. BullMQ/Redis stack for TTS job completion events.  
3. Ops alerting pipeline ready to capture fallback triggers.

**Risks to Plan**
- Third-party push/email provider throttling test runs → mitigate by stubbing provider for PR tests, reserve nightly real runs.

---

## Approval

- [ ] Product Manager: __________ Date: __________  
- [ ] Tech Lead: __________ Date: __________  
- [ ] QA Lead: __________ Date: __________

**Comments:** ______________________________

---

## Appendix

**Knowledge Base:** `risk-governance.md`, `probability-impact.md`, `test-levels-framework.md`, `test-priorities-matrix.md`  
**Related Docs:** docs/prd.md, docs/epics.md#epic-6-live-sync--notifications, docs/architecture-webapp.md, docs/architecture.md

---

**Generated by**: BMad TEA Agent – Test Architect Module (v4.0)
