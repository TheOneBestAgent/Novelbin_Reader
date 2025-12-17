# Story 4.1: Play/Pause TTS for Any Chapter Segment

Status: ready-for-dev

## Story

As a reader,  
I want to start and pause TTS playback for any chapter segment,  
so that I can listen while reading.

## Acceptance Criteria

1. **Immediate play/pause responsiveness**  
   - Given a reader selects text or taps the play button in the reader shell, when they request playback the UI submits a job to the TTS service and audio begins (or resumes) within **300 ms UI feedback / <3 s audio start** as defined in `docs/prd.md`.  
   - Pressing pause stops playback within 300 ms, stores timestamp + queue state, and updates UI icons/ARIA labels. Reduced-motion users receive non-animated feedback.
2. **Segment selection + queueing**  
   - Users can play the entire chapter, selected paragraph(s), or a range chosen via highlight. UI shows remaining time, progress, and allows jumping between queued segments.  
   - Backend handles queue management (BullMQ) per user/book, supports idempotent requests, and returns job IDs + status updates via WebSockets (`tts.status.v1`).
3. **State sync + fallbacks**  
   - Playback state persists across navigation/device changes by storing active job info, timestamp, and voice settings (ties to Story 3.3). When re-entering the reader, controls reflect current status (playing, paused, buffering, error) within 1 second.  
   - Errors (rate limits, missing credentials) surface actionable messages and fallback instructions (e.g., “retry later”); ops logs capture correlationId + failure details.
4. **Compliance (security, accessibility, telemetry)**  
   - All API calls enforce JWT/RBAC, rate limiting, and log Winston metrics (`tts.play`, `tts.pause`, `tts.error`).  
   - UI meets WCAG 2.1 AA: focusable controls, ARIA labels describing state, keyboard shortcuts (space, K). Axe audits show zero critical issues.  
   - Observability: Ops dashboards/metrics track job durations, queue depth, and failure rates for Epic 7 readiness.

## Tasks / Subtasks

- [ ] **Backend services (AC 1–4)**  
  - [ ] Implement `apps/reader-api/src/modules/tts` with endpoints:  
    - `POST /api/tts/play` (text/chapterId/segment, voice params)  
    - `POST /api/tts/pause` (jobId)  
    - `GET /api/tts/jobs/:jobId` (status/history)  
  - [ ] Use BullMQ queue + worker (extend `apps/tts-worker`) to call Edge TTS or placeholder engine, stream audio to storage (S3/local) or direct to client via signed URLs.  
  - [ ] Integrate caching for repeated segments, dedupe concurrent requests, and enforce SLA (<3 s start).  
  - [ ] Emit WebSocket events (`tts.status.v1`) when job state changes; include correlationId + metadata for UI synchronization.  
  - [ ] Add Supertest/integration tests verifying play/pause lifecycle, queue behavior, and auth/rate limiting.
- [ ] **Frontend reader integration (AC 1–3)**  
  - [ ] Build TTS control bar within `apps/reader-ui/src/features/reader/tts`, using TanStack Query for API calls + WebSocket hooks for status updates.  
  - [ ] Support highlight-based segment selection, queue view, and playback timeline. Provide keyboard shortcuts (space/pause, arrow skip), tooltips, and accessible labels.  
  - [ ] Implement optimistic UI state with fallback modals when audio fails (with retry). Persist state via Zustand store hooking into Story 3.3 preferences.  
  - [ ] Ensure mobile bottom sheet, tablet overlay, and desktop side panel align with UX design tokens.
- [ ] **State persistence + telemetry (AC 3–4)**  
  - [ ] Store active job info in Mongo/Redis so cross-device resume works (ties into Story 2.3 progress).  
  - [ ] Log metrics to ops dashboard (job duration, queue depth, failure counts). Provide `/api/tts/metrics` endpoint for future Epic 7 usage.  
  - [ ] Update `docs/development-guide-webapp.md` with new env vars (`TTS_QUEUE_CONCURRENCY`, `EDGE_TTS_REGION/KEY`, `TTS_MAX_SEGMENT_LENGTH`) and local dev instructions.
- [ ] **Testing & QA alignment**  
  - [ ] Follow `docs/test-design-epic-4.md` (if available) or extend Epic 3 plan: Playwright spec verifying play/pause, highlight selection, cross-device state, and accessibility.  
  - [ ] Unit tests for TTS store, WebSocket hooks, and segment selection utilities.  
  - [ ] Worker tests ensuring audio generation completes within SLA, handles retries, and logs metrics.  
  - [ ] Add synthetic monitoring script for TTS endpoints (latency + success rate).

## Dev Notes

- **Dependencies:** Builds on Stories 2.1–2.3 (reader shell/progress), Story 3.3 (preferences), and ingestion/story context from Epic 1.  
- **Architecture alignment:** Follow Nx structure (`apps/reader-api/src/modules/tts`, `apps/tts-worker`, shared contracts in `libs/shared/api-contracts/src/tts`). Use response envelope + naming conventions from `docs/architecture.md`.  
- **Performance:** Cache repeated segments, prefetch voice metadata, and keep queue concurrency configurable to meet <3 s start requirement.  
- **Security:** Guard against overuse with rate limiting/quota; sanitize text before sending to TTS service; ensure stored audio is access-controlled (signed URLs).  
- **Accessibility:** Provide focus indicators, descriptive ARIA labels (“Play current paragraph”), and ensure controls work with keyboard + screen readers.  
- **Observability:** Structured logs with correlation IDs for all TTS actions, metrics for queue depth + average job duration, and alarms for high failure rates.

### Project Structure Notes

- Backend: `apps/reader-api/src/modules/tts/*`, `apps/tts-worker/src/jobs/tts.job.ts`, `libs/shared/api-contracts/src/tts/*`, `apps/reader-api/src/ws/events/tts-status.event.ts`.  
- Frontend: `apps/reader-ui/src/features/reader/tts/*`, `apps/reader-ui/src/features/reader/stores/useTtsStore.ts`, `apps/reader-ui-e2e/src/tests/reader/tts.spec.ts`.  
- Docs: update `docs/api-contracts-webapp.md`, `docs/development-guide-webapp.md`, `docs/test-design-epic-4.md` (if present).

### Testing Requirements

- P0: Play/pause latency, queue status, cross-device state (Playwright + API tests).  
- P1: Accessibility audits, error handling, telemetry metrics, rate limiting.  
- Performance tests ensuring queue handles concurrent jobs without exceeding SLA.  
- Security tests verifying auth/rate limit + sanitized inputs.

## Latest Technical Information

- `@tanstack/react-query` 5.90.12 – mutation + subscription management.  
- `@tanstack/react-router` 1.141.4 – route-level loaders for voice metadata.  
- `zustand` 5.0.9 – TTS UI state store.  
- `@headlessui/react` 2.2.9 – accessible control surfaces.  
- BullMQ latest (5.x) for queue, Node 22 runtime.  
- Edge TTS (`edge-tts@6.x`) or alternative service per architecture.

### References

- `docs/epics.md` – Epic 4 Story 4.1 requirements  
- `docs/prd.md` – TTS success criteria + SLA  
- `docs/architecture.md` / `docs/architecture-webapp.md` – stack, WebSocket patterns, queue design  
- `docs/ux-design-specification.md` – TTS control visuals + accessibility  
- `docs/test-design-epic-4.md` (if available) + `docs/test-design-epic-3.md` for risk context  
- `docs/development-guide-webapp.md` – env setup  
- `docs/source-tree-analysis.md` – notes missing TTS routes/worker

## Dev Agent Record

### Context Reference

- Story authored via `*create-story` workflow (Scrum Master Bob, YOLO mode).

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO).

### Debug Log References

- Planning artifact only.

### Completion Notes List

- Defined backend queue + API contracts, WebSocket updates, UI controls, state persistence, telemetry, and testing strategy required to deliver reliable play/pause TTS across devices.

### File List

- `docs/sprint-artifacts/4-1-play-pause-tts-for-any-chapter-segment.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/test-design-epic-4.md` (or updated test plan)  
- `apps/reader-api/src/modules/tts/*`  
- `apps/tts-worker/src/jobs/tts.job.ts`  
- `libs/shared/api-contracts/src/tts/*`  
- `apps/reader-ui/src/features/reader/tts/*`  
- `apps/reader-ui/src/features/reader/stores/useTtsStore.ts`  
- `apps/reader-ui-e2e/src/tests/reader/tts.spec.ts`
