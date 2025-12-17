# Story 2.3: Resume Reading Across Devices

Status: ready-for-dev

## Story

As a reader,  
I want the app to remember my progress and resume seamlessly,  
so that I can pick up where I left off on any device.

## Acceptance Criteria

1. **Automatic checkpoint capture**  
   - Given a user scrolls through a chapter in the reader shell, when they pause or exit (route change, tab close, inactivity) the UI posts a checkpoint to the backend within 1 second containing `userId`, `bookId`, `chapterId`, `chapterSlug`, `chapterTitle`, DOM anchor/paragraph index, scroll percentage, estimated timestamp, TTS playback marker (if active), and device metadata (platform, viewport).  
   - Backend upserts the progress document with optimistic concurrency, version stamping, and deduplicates by `userId + bookId`. Writes return `{ success, data, error, meta, correlationId }`. P95 write latency ≤ 1 second (PRD NFR1). Failures surface actionable UI toasts and the local cache queues unsent checkpoints until network recovers.
2. **Resume card + in-reader jump**  
   - Given checkpoint data exists, when the reader opens the app they see a "Continue reading" card on Home plus an inline prompt inside the reader shell that shows book cover, chapter title, timestamp, and call-to-action (CTA).  
   - Selecting the CTA (desktop/mobile) loads the stored chapter, scrolls to the saved anchor without CLS >0.1, focuses the bookmarked paragraph, and resumes TTS (if applicable) from stored time offset. Empty states display friendly prompts when no progress is recorded. Accessibility: keyboard focus lands on CTA, ARIA labels describe location/time, and reduced-motion settings skip scroll animations.
3. **Multi-device sync + conflict resolution**  
   - Given the reader uses multiple devices, checkpoints saved on one device propagate to others within 2 seconds through WebSocket events (`library.progress.v1`) or background refetch; stale clients display "refresh to latest progress" when a newer checkpoint version exists.  
   - If simultaneous updates occur, the backend prevents corruption by comparing `version`/`updatedAt`; conflicts return 409 with latest payload so the UI can merge (e.g., prompt user with "Latest timestamp from Device X or keep current?"). All state transitions are idempotent to avoid duplicates.
4. **Operational visibility + compliance**  
   - Expose `/api/progress/metrics` or integrate progress stats into existing ops endpoints so dashboards (Epic 7) track checkpoint success rate, conflict counts, and P95 latency. Structured Winston logs include hashed userId, bookId, correlationId, source device, and save outcome.  
   - Adhere to architecture guardrails: JWT + RBAC enforced, responses follow envelope, data stored in Mongo with indexes on `userId`, `bookId`, `updatedAt`, and TTL for stale checkpoints if configured. Axe/Playwright accessibility audits show zero critical findings on Continue card + resume prompts.

## Tasks / Subtasks

- [ ] **Backend progress model & persistence (AC 1,3,4)**  
  - [ ] Create `apps/reader-api/src/modules/progress/models/reader-progress.model.ts` with schema fields: `userId`, `bookId`, `bookSlug`, `bookTitle`, `chapterId`, `chapterSlug`, `chapterTitle`, `scrollPercentage`, `domPath`, `paragraphIndex`, `pixelOffset`, `ttsTimestamp`, `ttsVoice`, `deviceInfo { platform, viewport, userAgentHash }`, `source`, `version`, `createdAt`, `updatedAt`. Add compound indexes for `userId+bookId` (unique) and `updatedAt`.  
  - [ ] Implement repository/service with atomic upsert + version increment using Mongoose transactions; guard against race conditions identified in `docs/test-design-epic-2.md` (Risk R-101).  
  - [ ] Provide migration + seed scripts under `database/migrations`/`database/seed` to preload sample progress entries for QA/playwright tests.
- [ ] **API routes + contracts (AC 1,3,4)**  
  - [ ] Expose `POST /api/progress` (save checkpoint), `GET /api/progress?bookId=`, `GET /api/progress/latest` (global continue card), and `GET /api/progress/metrics`. Validate payloads with shared Zod schemas inside `libs/shared/api-contracts/src/progress/*`.  
  - [ ] Ensure responses include correlationId, enforce auth/roles, and support conditional requests (`If-None-Match` or `If-Modified-Since`) to reduce payload size. Document endpoints in `docs/api-contracts-webapp.md`.  
  - [ ] Write Supertest/Vitest integration suites verifying optimistic concurrency, conflict responses, latency budget (mock timers), and auth failures.
- [ ] **WebSocket + sync plumbing (AC 3)**  
  - [ ] Extend `apps/reader-api/src/ws` to emit `library.progress.v1` events whenever a checkpoint changes; payload includes bookmark metadata, version, and correlationId. Use Redis pub/sub for fan-out.  
  - [ ] Update WebSocket client helpers (`apps/reader-ui/src/features/reader/realtime/*`) to subscribe, reconcile Zustand/TanStack Query caches, and surface refresh prompts. Include offline queue + retry logic.
- [ ] **Reader UI integration (AC 1,2,3)**  
  - [ ] Create `useReaderProgressStore` (Zustand 5.0.9) for local checkpoint buffering (scroll events, TTS timestamps) with debounced flush (500 ms) and persist fallback using IndexedDB/localStorage. Handle queue failure modes (e.g., storage quota exceeded) with user notifications and graceful degradation.  
  - [ ] Build Continue card component on home/dashboard plus inline prompt inside reader shell (extending Story 2.1 layout). Use TanStack Query 5.90.12 hooks for retrieving latest checkpoint and hooking into mutation lifecycle.  
  - [ ] Implement scroll restoration logic in `ChapterContent` that reads stored DOM path/paragraph index, scrolls with `scrollIntoView` respecting reduced-motion, and adjusts TTS playback when applicable. Provide skeleton + error states per UX spec.  
  - [ ] Instrument telemetry events (`reader.progress.save`, `reader.progress.resume`, `reader.progress.conflict`) via shared logging helper.
- [ ] **Continue/TTS resumption (AC 2)**  
  - [ ] Integrate TTS controls (Story 4.x dependency) placeholders by storing voice + timestamp even if playback features are not yet delivered; document TODOs for future stories.  
  - [ ] Provide bridging functions so when TTS modules arrive they can query stored timestamp and resume audio seamlessly.
- [ ] **Ops + documentation updates (AC 4)**  
  - [ ] Add progress metrics/alerts descriptions to `docs/development-guide-webapp.md` and `docs/test-design-epic-2.md` coverage tables (P0 resume latency spec).  
  - [ ] Update `.env.*` schema with config flags (`PROGRESS_SAVE_DEBOUNCE_MS`, `PROGRESS_MAX_TTL_MINUTES`) and document default values.  
  - [ ] Ensure ops dashboard (future Epic 7) has placeholders or instructions for wiring progress stats once UI lands.
- [ ] **Testing + accessibility (AC 1-4)**  
  - [ ] Follow test plan from `docs/test-design-epic-2.md`: Playwright scenario that saves progress on Device A, verifies Continue card on Device B within 2 s, handles conflict/resolution, and runs keyboard-only flows.  
  - [ ] Add Axe scans on Continue card + resume prompt; ensure focus order and ARIA labels meet WCAG.  
  - [ ] Unit tests for Zustand store persistence/rehydration, scroll restoration utilities, and offline queue.  
  - [ ] Integration tests for WebSocket event propagation using mocked Redis pub/sub.

## Dev Notes

- **Dependencies:** Reuse Story 2.1/2.2 patterns for UI and telemetry. Requires ingestion from Stories 1.2–1.3 for chapter metadata. Future Epic 6 extends real-time features.  
- **Architecture alignment:** Follow `docs/architecture.md` structure — backend in `apps/reader-api/src/modules/progress`, shared contracts in `libs/shared/api-contracts`, UI in `apps/reader-ui/src/features/reader/progress`. Use Tailwind 4 + Headless UI per UX guidelines. Use MongoDB 7.x and Redis 8.4 as per architecture.md.  
- **Data integrity & performance:** Guard writes with optimistic concurrency & indexes to mitigate R-101 (data corruption). Enforce <1 s P95 write latency and <2 s resume fetch per PRD NFR1. Use debounced saves, batched requests, WebSocket invalidations.  
- **Security & privacy:** JWT auth + RBAC on endpoints, hashed user IDs in logs, sanitize user agent metadata, store only necessary device info.  
- **Accessibility:** Continue card + resume prompts keyboard operable, descriptive ARIA labels, respect reduced-motion, maintain focus order per `docs/ux-design-specification.md`.  
- **Observability:** Emit structured logs/metrics for saves/resumes/conflicts to monitor sync health. Include correlationId from API in UI logs for debugging.  
- **Rollout considerations:** Feature flag for auto checkpointing, migration rollback notes, offline queue graceful degradation.

### Project Structure Notes

- Backend  
  - `apps/reader-api/src/modules/progress/` — routes, controllers, services, models, tests  
  - `apps/reader-api/src/ws/events/library-progress.event.ts` — WebSocket emissions  
  - `database/migrations/*` & `database/seed/*` — progress schema + fixtures
- Shared  
  - `libs/shared/api-contracts/src/progress/` — DTOs, Zod schemas, builders  
  - `libs/shared/utils` — telemetry/logging helpers
- Frontend  
  - `apps/reader-ui/src/features/reader/progress/` — Continue card, resume prompt, hooks  
  - `apps/reader-ui/src/features/reader/stores/useReaderProgressStore.ts` — Zustand store  
  - `apps/reader-ui/src/features/reader/hooks/useProgressQuery.ts` — TanStack Query logic  
  - `apps/reader-ui-e2e/src/tests/reader/progress.spec.ts` — Playwright coverage

### Testing Requirements

- Reference `docs/test-design-epic-2.md`: P0 resume latency + accuracy, P1 accessibility, telemetry instrumentation, cross-device sync. Playwright multi-device scenario (two browser contexts) verifying Device A save → Device B continue ≤2 s, conflict workflow, offline queue fallback; integrate Axe audits for Continue card and resume prompts.  
- Vitest/RTL for progress store (hydration, debounce), scroll restoration utilities, offline queue behavior.  
- Supertest + Mongo memory server for API concurrency tests.  
- Mocked Redis pub/sub tests for WebSocket integration.  
- Lighthouse performance budget ensuring CLS, FID within target for resume flows.

## Latest Technical Information

- `@tanstack/react-query` **5.90.12** — use newest cache invalidation + offline mutations for checkpoint queueing.  
  - Docs: https://tanstack.com/query/latest/docs/framework/react/overview  
- `@tanstack/react-router` **1.141.4** — leverage route loaders for prefetching progress and `useNavigate` for resume CTA.  
  - Docs: https://tanstack.com/router/latest  
- `zustand` **5.0.9** — persist progress store with new middleware API (versioned migrations).  
  - Docs: https://docs.pmnd.rs/zustand  
- `@headlessui/react` **2.2.9** — accessible dialog/toast components for resume prompts.  
  - Docs: https://headlessui.com  
- Recommended WebSocket stack: reuse existing `ws` helpers defined in architecture (Node 22 + Redis pub/sub).

### References

- `docs/epics.md` — Epic 2 Story 2.3 requirements & ACs  
- `docs/prd.md` — FR4–FR7, NFR1, user journey “Nia” referencing bookmark/resume behavior  
- `docs/architecture.md` & `docs/architecture-webapp.md` — stack, response envelope, structure, real-time strategy  
- `docs/ux-design-specification.md` — responsive layout, accessibility, Continue card UX cues  
- `docs/test-design-epic-2.md` — risk matrix R-101/R-103/R-105 and P0/P1 coverage  
- `docs/development-guide-webapp.md` — workspace commands, env configuration  
- `docs/source-tree-analysis.md` — backend current state (gaps: progress module missing)  
- `docs/sprint-artifacts/2-1-responsive-reader-shell-with-typography-controls.md` & `docs/sprint-artifacts/2-2-bookmark-creation-and-management.md` — upstream learnings to reuse stores/telemetry patterns

## Dev Agent Record

### Context Reference

- Story drafted by Scrum Master Bob via `*create-story` workflow in YOLO mode.

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO).

### Debug Log References

- Planning artifact only; runtime logs generated during implementation/testing.

### Completion Notes List

- Defined Mongo progress schema + migrations, optimistic concurrency, WebSocket events, REST contracts, and ops metrics for checkpoint persistence.  
- Extended reader UI with Continue card/resume prompt, Zustand store, scroll restoration, offline queue, and telemetry instrumentation.  
- Added comprehensive test plan (Playwright multi-device, Axe audits, Supertest concurrency, Redis pub/sub unit tests) plus documentation/env updates.

### File List

- `docs/sprint-artifacts/2-3-resume-reading-across-devices.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/test-design-epic-2.md`  
- `apps/reader-api/src/modules/progress/*`  
- `apps/reader-api/src/ws/events/library-progress.event.ts`  
- `libs/shared/api-contracts/src/progress/*`  
- `apps/reader-ui/src/features/reader/progress/*`  
- `apps/reader-ui/src/features/reader/stores/useReaderProgressStore.ts`  
- `apps/reader-ui/src/features/reader/hooks/useProgressQuery.ts`  
- `apps/reader-ui-e2e/src/tests/reader/progress.spec.ts`  
- `database/migrations/*`, `database/seed/*`
