# Test Design: Epic 8 - Security & Access Control

**Date:** 2025-12-16  
**Author:** Murat (TEA)  
**Status:** Draft

---

## Executive Summary

**Scope:** full test design for Epic 8 (JWT authentication, secure access, RBAC enforcement).

**Risk Summary:**

- Total risks identified: 6
- High-priority risks (≥6): 3
- Critical categories: SEC, OPS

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
| R-801 | SEC | JWT tokens not invalidated/rotated; stolen tokens allow lateral movement across reader/admin roles. | 2 | 3 | 6 | Rotate keys, enforce token TTL, add logout/invalidate endpoints, and cover via automation. | Backend (Auth) | Sprint 8 Wk1 |
| R-802 | SEC | RBAC misconfiguration exposes admin/support APIs to basic readers. | 2 | 3 | 6 | Centralize role checks, add integration tests for each route, and monitor with audit logs. | Backend (Security) | Sprint 8 Wk1 |
| R-803 | OPS | WebSocket sessions stay active after logout/role change, giving ghost access to protected data. | 3 | 2 | 6 | Propagate revocation events to sockets, add Playwright cross-session tests, and log disconnects. | Backend + Frontend | Sprint 8 Wk2 |

### Medium-Priority Risks (Score 3-4)

| Risk ID | Category | Description | Prob. | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----- | ------ | ----- | ---------- | ----- |
| R-804 | SEC | Password or magic-link flows lack brute-force protections, enabling credential stuffing. | 2 | 2 | 4 | Rate limit + captcha, test lockouts, and add monitoring. | Backend |
| R-805 | SEC | Audit trail incomplete; role changes or failed logins not logged with correlation IDs. | 2 | 2 | 4 | Structured logging tests verifying audit records across flows. | DevOps |

### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Prob. | Impact | Score | Action |
| ------- | -------- | ----------- | ----- | ------ | ----- | ------ |
| R-806 | BUS | Security messaging (errors, warnings) inconsistent, confusing users. | 1 | 2 | 2 | Monitor |

---

## Test Coverage Plan

### P0 (Critical) - Run on every commit

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| FR29 – JWT auth login/logout/refresh | API/E2E | R-801 | 3 | QA + Backend | Covers login, refresh token rotation, forced logout/invalidation flows. |
| FR30 – Role-based access enforcement (REST/WebSocket) | Integration/E2E | R-802, R-803 | 4 | QA | Tests reader/admin/support hitting restricted APIs + sockets. |
| Session revocation propagation | Integration/E2E | R-803 | 2 | Frontend + Backend | Playwright ensures logout event disconnects sockets and clears data. |

**Total P0**: 9 tests, 18 hours

### P1 (High) - Run on PR to main

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Rate limiting + lockout for login/magic link | Integration | R-804 | 3 | Backend | Simulates brute-force attempts to confirm lockouts. |
| Audit log completeness (role change, failed login) | Integration | R-805 | 3 | DevOps | Ensures structured entries include correlationId/user/IP. |
| Multi-factor / secret rotation hooks (if configured) | Integration | R-801 | 2 | Backend | Validates optional MFA or secret refresh flows. |
| WebSocket token refresh (silent renew) | E2E | R-803 | 2 | Frontend | Confirms sockets update tokens without reconnect storms. |
| Security UX messaging consistency | Component | R-806 | 2 | Frontend | Snapshot + i18n tests for error copy. |

**Total P1**: 12 tests, 12 hours

### P2 (Medium) - Run nightly/weekly

| Requirement | Test Level | Risk Link | Test Count | Owner | Notes |
| ----------- | ---------- | --------- | ---------- | ----- | ----- |
| Token entropy and signing verification | Integration | R-801 | 2 | Backend | Ensures keys rotate and tokens signed as expected. |
| Pen-test simulation scripts (OWASP top auth issues) | Tooling | R-804 | 3 | DevSecOps | Automated suite hitting common auth weaknesses. |
| Audit log retention/export | Integration | R-805 | 3 | DevOps | Validates logs exportable and retained per policy. |
| Security runbook/docs validation | Manual/Script | - | 2 | SM/QA | Confirms docs match actual behavior. |

**Total P2**: 10 tests, 4 hours

### P3 (Low) - Run on-demand

| Requirement | Test Level | Test Count | Owner | Notes |
| ----------- | ---------- | ---------- | ----- | ----- |
| Chaos test: revoke keys mid-session | Tooling | 1 | DevSecOps | Ensures global logout + service recovery. |
| External pen-test/bug bounty triage rehearsal | Manual | 1 | Security | Tabletop exercise verifying response process. |

**Total P3**: 2 tests, 1 hour

---

## Execution Order

### Smoke Tests (<5 min)

- [ ] Login + logout + token invalidation (API) – 2 min  
- [ ] Reader blocked from admin API (Playwright) – 1.5 min  
- [ ] Socket disconnect on logout (Playwright) – 1.5 min

### P0 Tests (<10 min)

- JWT lifecycle (login/refresh/logout)  
- RBAC enforcement (REST + WebSocket)  
- Session revocation propagation

### P1 Tests (<30 min)

- Rate-limit/lockout  
- Audit logging  
- WebSocket token refresh + security copy

### P2/P3 Tests (<60 min)

- Token entropy, pen-test scripts, audit export, documentation, chaos, tabletop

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

- Auth service fixtures (users across roles), token signing keys, mock WebSocket servers
- Rate-limiter configuration + ability to simulate brute-force
- Audit log storage accessible for automated assertions
- Playwright automation accounts for each persona

---

## Quality Gate Criteria

- **P0 pass rate**: 100%  
- **P1 pass rate**: ≥95%  
- **P2/P3 pass rate**: ≥90%  
- Token TTL/rotation requirements enforced; RBAC ensures zero unauthorized access in tests  
- All auth-related alerts/logs present with correlation IDs

### Non-Negotiable Requirements

- [ ] Login/logout flows rotate tokens and invalidate sessions immediately.  
- [ ] Readers cannot access admin/support REST or WebSocket channels.  
- [ ] Logout or role change disconnects sockets and clears cached data.  
- [ ] Audit logs capture every auth event with actor and timestamp.

---

## Mitigation Plans

### R-801: Token compromise
- Rotate signing keys, enforce refresh TTL, add logout/invalidate endpoints, and monitor via tests.

### R-802: RBAC exposure
- Central middleware + integration coverage per route, plus audit logging when privileged routes called.

### R-803: Ghost sessions
- WebSocket revocation events, UI watchers, and Playwright tests covering multi-tab behavior.

---

## Assumptions and Dependencies

**Assumptions**
1. JWT secrets stored securely (Docker secrets) and accessible in CI for testing.  
2. WebSocket infra supports token refresh/disconnect events.  
3. Audit log pipeline (from Epic 7) available for assertions.

**Dependencies**
1. Ops dashboards to surface auth/role alerts.  
2. Frontend login UI + session storage integrated with backend APIs.  
3. Notification pipeline to inform OPS when suspicious auth events occur.

**Risks to Plan**
- External identity provider (if added later) may change flows; adjust tests accordingly.

---

## Approval

- [ ] Product Manager: __________ Date: __________  
- [ ] Tech Lead: __________ Date: __________  
- [ ] QA Lead: __________ Date: __________

**Comments:** ___________________________________

---

## Appendix

**Knowledge Base References:** `risk-governance.md`, `probability-impact.md`, `test-levels-framework.md`, `test-priorities-matrix.md`  
**Related Docs:** docs/prd.md, docs/epics.md#epic-8-security--access-control, docs/architecture-webapp.md, docs/architecture.md

---

**Generated by**: BMad TEA Agent – Test Architect Module (v4.0)
