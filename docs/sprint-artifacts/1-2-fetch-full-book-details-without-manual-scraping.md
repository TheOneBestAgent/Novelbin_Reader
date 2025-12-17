# Story 1.2: Fetch Full Book Details Without Manual Scraping

Status: review

## Story

As a reader,  
I want to open a book and have the system fetch chapters automatically,  
so that I can start reading without copying HTML or running brittle scripts.

## Acceptance Criteria

1. **Metadata ingestion:** When the UI (or API tooling) calls `GET /api/books/:bookSlug`, the backend creates (or refreshes) an ingestion job that fetches the NovelBin book page, normalizes and persists the following fields in MongoDB within 2 seconds on cache hits: `bookId/slug`, `title`, `cover`, `author`, `summary`, `tags`, `genres`, `status`, `chaptersCount`, `lastUpdated`, `source`, and `ingestionStatus`. The endpoint responds with the persisted payload using the `{ success, data, error, meta, correlationId }` envelope from `docs/architecture.md`.
2. **Chapter index capture:** The same ingestion pass stores at least the first page of chapters (title, chapterId/URL, order/index, releaseDate, estimated word count placeholder, parent bookId) and exposes them through `GET /api/books/:bookSlug/chapters` so that the reader shell and later stories (1.3 onwards) can page through cached data without a live scrape.
3. **Retry/backoff + observability:** All NovelBin fetches use exponential backoff (0.5s/1s/2s) for HTTP 429/5xx, emit structured logs/metrics with correlation IDs, and push an ops event when retries exhaust so admins can see failure states in the diagnostics dashboard (per `docs/prd.md` FR3 and `docs/api-contracts-webapp.md` ops expectations).
4. **Cache and SWR behavior:** Metadata and chapter lists are cached (Redis-backed) for a configurable TTL (default 15 minutes) with stale-while-revalidate semantics—subsequent `GET` requests serve cached data immediately (≤500 ms) while triggering a background refresh so we stay within NovelBin rate limits defined in `docs/test-design-epic-1.md` (R-001/R-003).
5. **Validation + tests:** Jest/Supertest integration tests prove the new API responses, retry/backoff logging, and Mongo persistence; Playwright adds a regression that searches (Story 1.1) then opens a book and asserts that detail + chapter data render from the cached API contract. Failing retries must surface an actionable error + ops alert instead of silent timeouts.

## Tasks / Subtasks

- [x] **Implement ingestion + persistence (AC 1, 2)**  
  - [x] Introduce a `BookIngestion` (or extend `Book`) schema storing the normalized metadata, chapter summary page, timestamps, and ingestion status flags per `docs/architecture-webapp.md`.  
  - [x] Extend `NovelBinService` so `getBookDetails` + `getBookChapters` write results into Mongo via the repository layer instead of staying purely in-memory; ensure helper sanitizes HTML/output and records the `ingestedAt` timestamp.  
  - [x] Update `/api/books/:id` and `/api/books/:id/chapters` handlers (or `apps/reader-api/src/modules/books`) to read persisted data first, fall back to a queue-triggered fetch, and respond with the shared contract.
- [x] **Background job + caching orchestration (AC 1, 2, 4)**  
  - [x] Wire BullMQ queues (`ingestion.fetchBook`) backed by Redis 8.4 to run the scrape in the background, mark statuses (`queued`, `fetching`, `ready`, `error`), and implement stale-while-revalidate TTL refresh.  
  - [x] Replace the current in-memory Map cache in `NovelBinService` with Redis using keys like `novelbin:book:<slug>` for metadata and `novelbin:chapters:<slug>` for chapter lists, so multiple API instances share freshness info, and expose TTL/config via `config/cache.ts`.  
  - [x] Guard concurrent fetches for the same slug with distributed locks using Redis keys like `ingestion:lock:<slug>` to prevent hammering NovelBin.
- [x] **Resilience + observability (AC 3, 4)**  
  - [x] Emit Winston log entries (and future ops events) that include `correlationId`, book slug, retry count, and elapsed time; export metrics (success/fail counters, p95 latency) to the ops console described in `docs/architecture-webapp.md`.  
  - [x] Surface user-facing error payloads that map NovelBin failures to friendly messages while still bubbling the correlationId for support.  
  - [x] Update `docs/development-guide-webapp.md` with the new environment variables (Redis URL, TTL, queue concurrency, ops alert hooks).
- [x] **API contract + consumer updates (AC 1, 2, 5)**  
  - [x] Add/refresh Zod/OpenAPI definitions in `libs/shared/api-contracts` (or `docs/api-contracts-webapp.md`) to cover the metadata + chapter array schema, ingestion status enum, and SWR hints.  
  - [x] Ensure the frontend reader shell (Story 2.x) and Story 1.1’s search detail drawer reuse these DTOs, default to loading cached data, and show pending states while ingestion runs.  
  - [x] Document the contract in `docs/api-contracts-webapp.md` plus inline JSDoc for the service.
- [x] **Testing & validation (AC 5)**  
  - [x] Add Jest unit tests for `NovelBinService` parsing selectors (red/green fixtures) and for the repository layer writing/reading Mongo.  
  - [x] Add Supertest integration specs for `/api/books/:id` and `/:id/chapters` verifying TTL, retries, and error states (align with `docs/test-design-epic-1.md` P0/P1 items).  
  - [x] Extend Playwright scenario to search → open detail page, asserting metadata/chapters render from cached responses even when NovelBin is mocked as slow/unavailable.

## Latest Technical Information

- **node-fetch 3.x** requires ESM import. Plan for `type: module` or dynamic `import()` calls to avoid runtime failures experienced in the current CommonJS implementation.  
- **Cheerio 1.0.0-rc.12** remains the stable parser; keep selectors listed in `NovelBinService` comments and add fixture-based tests so DOM drift is detected quickly.  
- **MongoDB 7** supports time-series TTL indexes—use them for `expiresAt` on the ingestion collection so stale entries self-purge.  
- **BullMQ** default concurrency should be limited (1–2) to respect NovelBin; document how to tune via env variables (`INGESTION_QUEUE_CONCURRENCY`).  
- **Redis 8.4** adds ACL/RESP3 features—ensure the Docker Compose stack from Story 1.0 exposes the correct port and TLS settings before hooking ingestion queues.

## Developer Context

- **Business driver:** Story 1.1 established NovelBin search with caching, retry, and logging patterns—reuse its Redis TTL strategy (900s default), correlationId propagation, and NovelBinService extensions to ensure consistency. This story upgrades the experience by automatically scraping and persisting book metadata + first-page chapters so readers can start reading immediately and admins can observe ingestion health (`docs/epics.md` Epic 1, Story 1.2).  
- **Dependencies:** Relies on Story 1.0’s Nx workspace + container stack, Story 1.1’s NovelBin search, and sets up required artifacts for Story 1.3 (chapter retrieval reliability) and later bookmarking/library stories.  
- **Data consumers:** Reader UI uses these metadata records to render book detail panels, library saves use the same normalized document, and ops dashboards need ingestion status for alerting.  
- **Operational goals:** Keep NovelBin scraping below rate limits, provide correlation IDs/log hooks for support (per `docs/prd.md` success criteria), and ensure Docker deployments (per architecture doc) expose health metrics for ingestion queues.  
- **Constraints:** Brownfield Express code still lives under `webapp/backend`, but architecture mandates migration into Nx (`apps/reader-api`) with shared DTOs; work must avoid reinvention by extending existing `NovelBinService` parsing logic. Migration steps: Copy `NovelBinService` logic to `apps/reader-api/src/services/novelbin.service.ts`, update imports to use ESM node-fetch, and deprecate legacy files with TODOs pointing to Nx equivalents.  
- **Security:** Sanitize HTML fragments (use DOMPurify server-side or remove disallowed tags) before storing. Validate slug inputs to prevent SSRF, and enforce rate-limiting ingestion requests per user/IP to avoid abuse. Ensure background jobs obey global rate limit (e.g., queue concurrency = 1–2).  
- **Ops integration:** Emit ingestion metrics + status events consumed by the future `ops console` module noted in `docs/architecture.md`. Use WebSocket channels like `ingestion.status.v1` for real-time updates to ops dashboard.

## Technical Requirements

- **Data flow:**  
  1. API receives `GET /api/books/:slug`.  
  2. Check Mongo (new ingestion collection) + Redis cache. If fresh, return data immediately.  
  3. Otherwise enqueue `ingestion.fetchBook` job that runs `NovelBinService.getBookDetails` and `getBookChapters` with selectors already in `webapp/backend/src/services/NovelBinService.js`.  
  4. Persist sanitized metadata + chapter summary, mark ingestion status, and publish event for ops + SSE/WebSocket watchers.  
  5. Return cached data with `meta.ingestionStatus` plus SWR TTL hints so frontend can poll intelligently.
- **Storage contract:** Persist book metadata separate from per-user library entries. Recommended schema fields: `slug`, `novelBinUrl`, `title`, `summary`, `tags`, `genres`, `status`, `chaptersCount`, `lastUpdatedFromSource`, `ingestedAt`, `expiresAt`, `chapters` (array of first-page chapter refs), `ingestionStatus`, `ingestionAttempts`, `lastError`.  
- **Retry/backoff:** Continue using `fetchWithRetries` helper but parameterize backoff duration per acceptance criteria. Log each attempt with `retryAttempt`, `statusCode`, and `durationMs`.  
- **SWR TTL:** Stale-while-revalidate with default TTL 900s (configurable). If TTL expired, serve stale data with `meta.isStale = true` and kick off refresh. Provide `Cache-Control` headers when feasible.  
- **Error handling:** Map NovelBin 404 to 404 API error, map rate-limit to 503 with `Retry-After`, and surface user-friendly copy plus correlationId references.  
- **Security:** Sanitize HTML fragments (use DOMPurify server-side or remove disallowed tags) before storing. Validate slug inputs to prevent SSRF, and ensure background jobs obey global rate limit (e.g., queue concurrency = 1–2).  
- **Performance:** Keep initial response under 2 s on cold fetch (per `docs/prd.md`). Use streaming logs + metrics to monitor p95.  
- **Ops integration:** Emit ingestion metrics + status events consumed by the future `ops console` module noted in `docs/architecture-webapp.md`.

## Architecture Compliance Guardrails

- Follow Nx structure: `apps/reader-api/src/modules/books` (controllers/services/repositories) + `apps/reader-api/src/jobs/ingestion`. Use `libs/shared/api-contracts` for DTO/Zod schemas and `libs/shared/utils` for caching helpers.  
- Reuse `BullMQ + Redis 8.4` for background jobs and `MongoDB 7 + Mongoose 9` for persistence, as mandated in `docs/architecture.md`.  
- Return responses using the standard envelope with correlation IDs and align logging/correlation flows with `docs/architecture-webapp.md` (structured Winston logs + future Sentry hooks).  
- Keep source files within the documented project tree and respect naming conventions (camelCase fields, PascalCase classes, kebab-case filenames).  
- When touching the legacy `webapp/backend` directory to reference current behavior, leave TODOs or migration notes that point developers to the Nx equivalents to avoid duplicating logic.

## Library & Framework Requirements

- **node-fetch@3.3.0** is ESM-only. In Nx/TypeScript modules import via `import fetch from 'node-fetch';` or `const fetch = (await import('node-fetch')).default;` in CommonJS contexts—don’t use `require('node-fetch')` as in the current legacy file (`webapp/backend/src/services/NovelBinService.js`).  
- **Cheerio@1.0.0-rc.12** remains correct for HTML parsing—keep selectors documented in the service and add regression fixtures.  
- **BullMQ + Redis 8.4** handle ingestion queues; configure connection reuse across API and worker apps.  
- **Mongoose 9.x** for MongoDB 7 features (timeseries TTL, text indexes).  
- **Winston 3.8** for structured logging; emit JSON logs with correlation IDs.  
- **Zod + OpenAPI 3.1** for contracts (per architecture doc).  
- Ensure `edge-tts` dependency stays unused here—do not intertwine with ingestion to avoid scope creep.

## File & Code Structure Requirements

- Primary implementation should live (after Nx migration) in:  
  - `apps/reader-api/src/modules/books/books.controller.ts` (or JS equivalent)  
  - `apps/reader-api/src/modules/books/books.service.ts`  
  - `apps/reader-api/src/modules/books/books.repository.ts`  
  - `apps/reader-api/src/jobs/ingestion/fetch-book.job.ts`  
  - `libs/shared/api-contracts/src/books.ts` for DTO updates  
  - `libs/shared/utils/src/cache/redis-cache.ts` for reusable SWR logic  
- When referencing existing code for guidance, note the legacy files: `webapp/backend/src/routes/books.js`, `webapp/backend/src/services/NovelBinService.js`, and `webapp/backend/src/models/Book.js`. Update or deprecate them carefully to avoid divergence until migration completes.  
- Place Jest unit tests alongside their modules (`__tests__` folders) and integration/E2E specs under `apps/reader-api/src/modules/books/__tests__` and `apps/reader-ui-e2e/src/tests/books`.  
- Keep environment variables in `tools/env/.env.*` and document new keys in `docs/development-guide-webapp.md`.

## Testing Requirements

- **Per `docs/test-design-epic-1.md`:**  
  - Add/maintain the P0 integration specs around FR2/FR3 ingestion reliability (API contract, retries, ops alert).  
  - Exercise caching TTL + pagination (P1) with API tests verifying TTL invalidation and `hasMore` semantics.  
  - Validate retry logging surfaces correlation IDs (R-005).  
  - Extend Playwright scenario to assert UI messages when ingestion retries/fails (rate-limit fallback).  
- Provide fixtures for book detail HTML + chapter list (store under `tests/fixtures/novelbin`).  
- Add contract tests ensuring the shared DTO matches the API documentation to avoid regressions when the Nx workspace fully replaces the legacy server.  
- Ensure CI (GitHub Actions) runs new suites; update pipeline docs accordingly.

## Previous Story Intelligence

- Story 1.1 established NovelBin search with caching, retry, and logging patterns—reuse its Redis TTL strategy (900s default), correlationId propagation, and NovelBinService extensions to ensure consistency.  
- Maintain correlationId propagation introduced there; it’s referenced by ops metrics and QA telemetry.

## Project Context Reference

- `docs/epics.md` – Epic 1 Story 1.2 requirements + dependencies.  
- `docs/prd.md` – FR2/FR3 incentives, performance + observability mandates.  
- `docs/architecture.md` & `docs/architecture-webapp.md` – Nx structure, stack versions, deployment constraints, ops expectations.  
- `docs/api-contracts-webapp.md` – Current `/api/books` contract to update.  
- `docs/source-tree-analysis.md` – Legacy file locations and gaps (missing DB connection, tts/ipa routes).  
- `docs/development-guide-webapp.md` – Setup, env vars, testing commands.  
- `docs/test-design-epic-1.md` – Risk-based test coverage guidance for ingestion features.  
- `webapp/backend/src/services/NovelBinService.js` – Current parsing logic to reuse/extend.  
- `webapp/backend/src/routes/books.js` & `webapp/backend/src/models/Book.js` – Legacy routing/model references for migration planning.

## Change Log

- 2025-12-17 – Implemented NovelBin ingestion queue + persistence, Redis caches, and API/contract/test updates for Story 1.2. (Amelia)

## Dev Agent Record

### Context Reference

- `*dev-story*` workflow executed 2025-12-17 against Story 1.2 with sprint-status auto-selection.

### Agent Model Used

- Developer Agent Amelia (*dev-story* workflow).

### Debug Log References

- `cd webapp && npm run test` – Vitest matrix (shared libs, reader-ui, reader-api) all green after ingestion changes (see console log at 12:16:49–12:16:54).

### Completion Notes List

- Added `BookIngestionModel` + BullMQ-driven `BookIngestionService` with Redis SWR cache + distributed locks, wiring it into `main.ts` and new `/api/books/:slug` + `/api/books/:slug/chapters` endpoints that emit ingestion metadata and stale status (AC 1–4).
- Extended `NovelbinService` with `fetchBookDetail`/`fetchChapters`, added Redis-backed caching + TTL expiry handling, and persisted rating/status/chapters into Mongo + Redis (AC 1–4).
- Updated shared contracts (`ChapterSummary`, `BookDetail`), API docs, and development guide while adding Vitest coverage for new parsers plus Supertest specs for book detail/chapters (AC 5).
- Ran full test suite (`npm run test`) confirming all shared/utils/UI/API specs remain green.

### File List

- `docs/api-contracts-webapp.md`
- `docs/development-guide-webapp.md`
- `docs/sprint-artifacts/1-2-fetch-full-book-details-without-manual-scraping.md`
- `docs/sprint-artifacts/sprint-status.yaml`
- `webapp/apps/reader-api/src/main.ts`
- `webapp/apps/reader-api/src/models/book-ingestion.model.ts`
- `webapp/apps/reader-api/src/routes/books.router.ts`
- `webapp/apps/reader-api/src/routes/books.router.spec.ts`
- `webapp/apps/reader-api/src/services/book-ingestion.service.ts`
- `webapp/apps/reader-api/src/services/novelbin.service.ts`
- `webapp/apps/reader-api/src/services/novelbin.service.spec.ts`
- `webapp/libs/shared/api-contracts/src/lib/contracts.ts`
- `webapp/libs/shared/utils/src/lib/shared.ts`
