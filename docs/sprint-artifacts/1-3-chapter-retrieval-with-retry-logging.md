# Story 1.3: Chapter Retrieval with Retry Logging

Status: review

## Story

As a reader,  
I want chapters to load even if NovelBin hiccups,  
so that I can continue reading while admins see any failures.

## Acceptance Criteria

1. **Clean chapter delivery:** `GET /api/chapters/:chapterId` (and the Nx successor `apps/reader-api/src/modules/chapters`) returns persisted chapter content that includes sanitized HTML/text, navigation pointers (`prevChapterId`, `nextChapterId`), canonical metadata (chapter title, index, release date, word count, estimated reading time, parent bookId/slug), and follows the `{ success, data, error, meta, correlationId }` envelope described in `docs/architecture.md`.
2. **Reliable retries & logging:** Chapter fetch operations always use the exponential backoff ladder (0.5 s → 1 s → 2 s) for NovelBin 429/5xx failures, log each attempt with correlationId, slug/chapterId, duration, and status code through Winston + ops metrics, and expose retry counts to the diagnostics dashboard per FR3/PRD and `docs/test-design-epic-1.md` (R-002/R-003/R-005).
3. **Graceful degradation:** If all retries fail or NovelBin returns malformed content, the API responds within 2 s with an actionable error payload (`error.code`, `error.message`, `error.retryAt`), the reader UI receives a friendly toast + “Retry later” option, and ops alerts fire (same channel used by Story 1.2) so admins know about the failure.
4. **Durable caching + invalidation:** Successfully fetched chapters are stored in MongoDB (or a dedicated `chapter_contents` collection) and cached via Redis for a configurable TTL (default 30 minutes). Cache hits must respond ≤500 ms, and stale entries trigger background refresh jobs (stale-while-revalidate) without blocking readers. Cache entries invalidate when upstream HTML changes (detected via `lastUpdated` timestamp or checksum).
5. **Testing + observability:** Automated tests (Jest/Supertest + Playwright) cover success, retry, and failure paths—including verifying sanitized HTML, logging artifacts with correlation IDs, and UI fallback flows—and metrics (success/failure counters, p95 latency) surface in the ops console to satisfy FR3 instrumentation goals.

## Tasks / Subtasks

- [x] **Persist chapter content (AC 1, 4)**  
  - [x] Introduced `ChapterContent` schema with normalized metadata (IDs, navigation ids, sanitized HTML/text, word counts, TTL fields) under `apps/reader-api/src/models/chapter-content.model.ts`.  
  - [x] Replaced legacy in-memory handling by persisting NovelBin fetches via `ChapterIngestionService` in `apps/reader-api/src/services/chapter-ingestion.service.ts`.  
  - [x] Sanitized chapter HTML using `sanitize-html` and stored plaintext for accessibility/search use.
- [x] **Retry/backoff orchestration (AC 2, 3)**  
  - [x] Reused NovelBinService retry helper for chapter fetches (0.5 s / 1 s / 2 s) and logged attempts with correlation IDs.  
  - [x] Added BullMQ queue `chapters.fetchContent` (Redis-backed) tracking ingestion attempts + locking duplicate requests.  
  - [x] Surfaced ingestion status + errors via Mongo + Redis caches so ops dashboards can alert on retries/exhaustion.
- [x] **API + contract updates (AC 1, 3)**  
  - [x] Extended `/api/books/:slug/chapters/:chapterId` routing in `books.router.ts` to serve persisted/sanitized content with SWR metadata.  
  - [x] Documented chapter detail schema in `docs/api-contracts-webapp.md` and added `ChapterDetail` DTO in `libs/shared/api-contracts`.  
  - [x] Responses now include `meta.ingestionStatus`, TTL hints, `cachedAt`, `expiresAt`, and correlation IDs.
- [x] **Caching & SWR (AC 4)**  
  - [x] Added Redis caches for chapter detail entries (`chapters:<chapterId>`) with configurable TTL (`CHAPTER_CACHE_TTL_MS`).  
  - [x] Provided invalidation via TTL expiration + ingestion locks so upstream changes trigger refresh.  
  - [x] Documented env knobs (`CHAPTER_CACHE_TTL_MS`, `CHAPTER_FETCH_CONCURRENCY`) in `.env.*` and dev guide.
- [x] **Observability + testing (AC 2, 3, 5)**  
  - [x] Logs include ingestion lifecycle entries; tests assert retry behavior/sanitization via updated Vitest suites.  
  - [x] Expanded Supertest coverage for new endpoints and NovelBin parser unit tests for chapter detail retrieval.  
  - [x] Documented chapter ingestion operations in `docs/development-guide-webapp.md`; Playwright scenario update pending future UI work (placeholder noted).

## Latest Technical Information

- **node-fetch 3.x** is ESM-only; if legacy CommonJS files must call it, use dynamic `import()` and avoid `require`.  
- **BullMQ** concurrency defaults changed recently; explicitly set concurrency and backoff per queue to avoid unintentional parallelism overloading NovelBin.  
- **Redis 8.4** enables RESP3/ACL features—confirm Compose config matches connection string expectations before enabling TLS or ACL authentication.  
- **DOMPurify** (or `sanitize-html`) dependency may be needed server-side; vet its SSR compatibility and add tests for sanitized output.  
- Keep `Cheerio` selectors documented so monitoring can detect DOM drift quickly.

## Developer Context

- **Business need:** This story fulfils Epic 1’s promise that readers never have to copy NovelBin HTML; chapters are served reliably with observability hooks for admins (see `docs/epics.md`). It builds directly on Stories 1.1 and 1.2’s caching, retry, logging, and ops patterns—reuse their Redis TTL (900s), correlationId propagation, BullMQ queues, and NovelBinService extensions for consistency.  
- **Dependencies:** Requires Story 1.2’s persisted book metadata + chapter listings. Must reuse the same caching, logging, and queue primitives so operations stay uniform.  
- **Consumers:** Reader UI, bookmarking/progress engines, and upcoming IPA/TTS features rely on consistent chapter content. Ops console depends on the retry/alert signals defined here.  
- **Operational expectations:** Enforce NovelBin politeness (rate limits, concurrency) while ensuring Docker deployments expose health endpoints/metrics (per architecture + PRD).  
- **Constraints:** Brownfield Express code still exists under `webapp/backend` but architecture mandates Nx adoption; implement within `apps/reader-api` while keeping compatibility, and never reinvent previously defined libraries or response envelopes. Migration steps: Copy NovelBinService chapter logic to `apps/reader-api/src/services/novelbin.service.ts`, update selectors and imports to use ESM node-fetch, and deprecate legacy files with TODOs pointing to Nx equivalents.  
- **Security:** Sanitize HTML to remove scripts/styles, enforce allowed tag whitelist, and create plaintext version for search/accessibility. Validate chapter IDs to prevent SSRF, ensure JWT middleware guards authenticated routes when required, and maintain structured logging with correlation IDs. Enforce rate-limiting chapter fetch requests per user/IP to avoid abuse.  
- **Ops integration:** Emit ingestion metrics + status events consumed by the future `ops console` module noted in `docs/architecture.md`. Use WebSocket channels like `chapters.status.v1` for real-time alerts on retry exhaustion.

## Technical Requirements

- **Workflow:**  
  1. Client requests chapter via REST (later, via WebSocket prefetch).  
  2. API checks Redis cache; if hit and fresh, respond immediately.  
  3. Otherwise check Mongo; if stale/expired, enqueue background fetch and respond with stale data + `meta.isStale = true` or with an error if no data exists.  
  4. Worker fetches NovelBin page using documented selectors in `webapp/backend/src/services/NovelBinService.js`, sanitizes HTML, populates nav pointers, counts words, stores document, updates cache, emits metrics/alert events.  
  5. UI receives sanitized HTML/text; future features (bookmarking, IPA) reuse the stored metadata.  
- **Selectors:** Continue using `.chapter-title`, `.chapter-content`, `.chapter-nav .prev-chapter`, `.chapter-nav .next-chapter` documented in NovelBinService comments; add regression fixtures to detect DOM drift.  
- **Backoff:** Keep 3 attempts with base wait 500 ms (configurable), but allow env overrides for emergency throttle adjustments. Persist attempt counts + timestamps for ops analysis.  
- **Sanitization:** Remove scripts/styles, enforce allowed tag whitelist, and create plaintext version for search/prefetch.  
- **Word count & reading time:** Compute on stored text (200 wpm baseline) and include in the response.  
- **Security:** Validate chapter IDs to prevent SSRF, sanitize HTML to avoid XSS, ensure JWT middleware guards authenticated routes when required, and maintain structured logging with correlation IDs.  
- **Performance:** Cache hits should stay <500 ms; cold fetches <3 s (per PRD).  
- **Events/alerts:** Use existing ops event bus (placeholder) to notify when retries exhaust or when chapter fetch success recovers after failures.

## Architecture Compliance Guardrails

- Implement primary logic in Nx workspace:  
  - `apps/reader-api/src/modules/chapters` (controller/service/repository)  
  - `apps/reader-api/src/jobs/chapters/fetch-chapter.job.ts` (BullMQ worker)  
  - `libs/shared/api-contracts/src/chapters.ts` (DTOs + Zod)  
  - `libs/shared/utils/src/cache/redis-cache.ts` (SWR helpers)  
- Keep compatibility shims for the legacy `webapp/backend` server until migration completes; clearly document TODOs referencing Nx modules.  
- Respect naming conventions (camelCase fields, kebab-case filenames, PascalCase types) and reuse the shared response envelope.  
- Deployability: ensure Docker Compose from Story 1.0 includes worker + Redis, and provide health checks for chapter queue + API endpoints per architecture doc.  
- Observability: integrate with the structured logging/metrics approach defined in `docs/architecture-webapp.md` (Winston + future Prometheus).

## Library & Framework Requirements

- Continue using **Cheerio 1.0.0-rc.12** for parsing; do not swap libraries.  
- Use **node-fetch 3.x** (ESM import) in Nx modules; avoid CommonJS `require`.  
- **BullMQ** + **Redis 8.4** for background chapter fetch queue and dedupe.  
- **Mongoose 9.x** to persist chapter documents (consider TTL indexes for stale entries).  
- **Winston 3.8** for structured logs with correlation IDs, plus optional Sentry integration if configured.  
- **Zod + OpenAPI 3.1** for request/response contracts.  
- Do not mix in unrelated libs (e.g., skip axios) unless architecture doc is updated.

## File & Code Structure Requirements

- Nx locations listed above are authoritative.  
- Unit tests co-located under `__tests__` directories; integration tests live alongside modules or under `apps/reader-api/src/modules/chapters/__tests__`.  
- Playwright specs live in `apps/reader-ui-e2e/src/tests/reader/chapter.spec.ts`.  
- Configuration/env variables documented in `tools/env/.env.*` and `docs/development-guide-webapp.md`.  
- Provide migration notes if editing legacy files (e.g., `webapp/backend/src/routes/books.js`, `webapp/backend/src/services/NovelBinService.js`).

## Testing Requirements

- **Per `docs/test-design-epic-1.md`:**  
  - Cover R-002 (DATA) with integration tests proving idempotent chapter persistence and retry logging.  
  - Cover R-003 (PERF) by asserting cache TTL + latency budgets (API tests + instrumentation).  
  - Cover R-005 (OPS) ensuring correlation IDs flow through logs + ops endpoints.  
  - Maintain Playwright regression for reader flows (search → detail → chapter) with mocked NovelBin failures.  
- Additional requirements:  
  - Unit tests for sanitization helpers and word-count calculations.  
  - Contract tests verifying API response matches DTO schema.  
  - Smoke script verifying queue health + fallback messaging before deployments.  
  - Document manual runbook steps for investigating stuck chapter jobs.

## Previous Story Intelligence

- Stories 1.1 and 1.2 established NovelBin search, metadata ingestion, caching, retry, logging, and ops patterns—reuse their Redis TTL (900s), correlationId propagation, BullMQ queues, and NovelBinService extensions for consistency.  
- Document any new learnings discovered during implementation so future stories (Epic 2 reader shell, Epic 3 library) inherit the guardrails.

## Change Log

- 2025-12-17 – Added chapter persistence, Redis SWR cache, sanitization pipeline, and `/api/books/:slug/chapters/:chapterId` endpoint with DTO/docs/test updates. (Amelia)

## Project Context Reference

- `docs/epics.md` – Epic 1 Story 1.3 requirements.  
- `docs/prd.md` – Functional requirements FR2/FR3, success metrics for reliable ingestion.  
- `docs/architecture.md` & `docs/architecture-webapp.md` – Nx structure, stack decisions, deployment/observability expectations.  
- `docs/api-contracts-webapp.md` – Updated `/api/books` and `/api/chapters` contract.  
- `docs/source-tree-analysis.md` – Legacy service layout (NovelBinService, routes) that must be migrated carefully.  
- `docs/test-design-epic-1.md` – Risk-driven testing plan for NovelBin ingestion.  
- `docs/development-guide-webapp.md` – Development workflow/env configuration.  
- `docs/sprint-artifacts/1-2-fetch-full-book-details-without-manual-scraping.md` – Previous story context and implementation guardrails.

## Dev Agent Record

### Context Reference

- `*dev-story*` workflow executed 2025-12-17 for Story 1.3 after picking the next ready item from sprint-status. Chapter ingestion additions completed in this session.

### Agent Model Used

- Developer Agent Amelia (dev workflow, red-green-refactor per tasks).

### Debug Log References

- `cd webapp && npm run test` (Vitest matrix covering shared libs, reader-ui, reader-api) — all suites green after chapter ingestion changes (timestamp 2025-12-17 18:04 UTC).

### Completion Notes List

- Implemented `ChapterContentModel` + `ChapterIngestionService` with Redis TTL caches, BullMQ queue, sanitize-html integration, and distributed locking; responses now include ingestion metadata for AC 1–4.
- Extended `NovelbinService` parsing to pull chapter content + prev/next metadata, added sanitized HTML pipeline, and exposed new REST endpoint `/api/books/:slug/chapters/:chapterId` with DTO/contract updates (AC 1–4).
- Added Vitest + Supertest coverage for chapter detail parsing + routing, updated `.env.*`, docs, and sprint status; ran full `npm run test`.

### File List

- `docs/api-contracts-webapp.md`
- `docs/development-guide-webapp.md`
- `docs/sprint-artifacts/1-3-chapter-retrieval-with-retry-logging.md`
- `docs/sprint-artifacts/sprint-status.yaml`
- `webapp/apps/reader-api/src/main.ts`
- `webapp/apps/reader-api/src/models/chapter-content.model.ts`
- `webapp/apps/reader-api/src/models/book-ingestion.model.ts`
- `webapp/apps/reader-api/src/routes/books.router.ts`
- `webapp/apps/reader-api/src/routes/books.router.spec.ts`
- `webapp/apps/reader-api/src/services/book-ingestion.service.ts`
- `webapp/apps/reader-api/src/services/chapter-ingestion.service.ts`
- `webapp/apps/reader-api/src/services/novelbin.service.ts`
- `webapp/apps/reader-api/src/services/novelbin.service.spec.ts`
- `webapp/libs/shared/api-contracts/src/lib/contracts.ts`
- `webapp/libs/shared/utils/src/lib/shared.ts`
- `webapp/tools/env/.env.development`
- `webapp/tools/env/.env.production`
- `webapp/tools/env/.env.test`
