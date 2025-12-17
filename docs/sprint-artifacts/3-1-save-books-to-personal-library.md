# Story 3.1: Save Books to Personal Library

Status: ready-for-dev

## Story

As a reader,  
I want to save books with metadata to my library,  
so that I can build a personal collection and access it on any device.

## Acceptance Criteria

1. **Add to library (create/upsert) with duplicate protection**  
   - Given a reader views book details (from Story 1.2 APIs) and taps "Add to Library", when the request is sent the backend upserts a library entry tied to `userId`, storing canonical metadata (bookId/slug, title, author, cover, synopsis, tags, source URL, latest chapter, progress summary, timestamps) within **2 seconds** (PRD NFR1).  
   - If the book already exists, the API responds with HTTP 200 and the latest entry without duplicates; unique constraints on `userId + bookId` prevent duplicates and respond with HTTP 409 + latest entry for multiple taps or cross-device. UI shows "Already in library" state offering "Go to library", "Update notes/tags", or "Remove". Optimistic concurrency ensures simultaneous edits resolve by versioning or prompts user to refresh. Failures return envelope `{ success:false, error:{code,message,details}, meta.correlationId }` with specific codes (e.g., 400 for invalid data, 401 for unauthorized), the UI surfaces actionable toasts, and local optimistic entry rolls back.
2. **Library view + metadata presentation**  
   - Given library entries exist, when the reader opens `/library` they see cards listing cover, author, reading progress (hooks into Story 2.3 checkpoints), tags/favorites, and last-read timestamp. Layout follows UX breakpoints (mobile bottom nav, tablet stack, desktop grid) and honors WCAG 2.1 AA (focus outlines, ARIA labels).  
   - List supports search, sort (A–Z, Recently Added, Recently Read), and filter chips (Favorites, In Progress). Empty/error/offline states match UX copy. Data fetched via TanStack Query with caching + background refresh.
3. **Telemetry, authorization, and operational visibility**  
   - All endpoints enforce JWT auth (`reader` role) and log Winston metrics (`library.add`, `library.duplicate`, `library.list`) with hashed userId + correlationId.  
   - Ops metrics surface totals + duplicate rates through `/api/library/metrics` (or existing ops endpoint) as prep for Epic 7 dashboards. Accessibility and performance audits (Playwright + Axe + Lighthouse) show zero critical issues on library cards and import flows.

## Tasks / Subtasks

- [ ] **Backend data model + persistence (AC 1–2,4)**  
  - [ ] Create `apps/reader-api/src/modules/library/models/library-entry.model.ts` with schema: `userId`, `bookId`, `bookSlug`, `title`, `subtitle`, `author`, `coverImage`, `synopsis`, `tags`, `status`, `sourceUrl`, `latestChapter`, `progressSummary`, `favorite`, `notesPreview`, `createdAt`, `updatedAt`, `version`. Add unique index on `{ userId, bookId }` (mitigates R-201) and supporting indexes for sorting.  
  - [ ] Implement repository/service layer for upsert, delete, list, and metadata sync (when ingestion updates book info). Use optimistic concurrency: increment `version` on updates, respond with 409 when stale `version` seen.  
  - [ ] Add migrate-mongo + seed scripts populating sample entries for QA/Playwright (per `docs/test-design-epic-3.md` prerequisites). Seed data should include diverse books (completed, in-progress, favorited) with realistic metadata and user associations for testing filters/sorts.
- [ ] **API routes + contracts (AC 1–4)**  
  - [ ] Build Express 5 routes under `apps/reader-api/src/modules/library/library.routes.ts`:  
    - `POST /api/library` (add/upsert)  
    - `GET /api/library?search=&sort=&filter=` (list)  
    - `GET /api/library/:bookId` (detail)  
    - `DELETE /api/library/:bookId` (remove)  
    - `GET /api/library/metrics` (ops)  
  - [ ] Validate payloads/query params with shared Zod schemas in `libs/shared/api-contracts/src/library/*`, enforce RBAC, respond with envelope + correlationId, support pagination headers, and include `AlreadyExists` errors for duplicates.  
  - [ ] Update `docs/api-contracts-webapp.md` + `libs/shared/api-contracts` to describe library DTOs, filters, and metrics payloads.  
  - [ ] Write Supertest/Vitest suites covering create/upsert, duplicate handling, delete, list filters, pagination, and auth failures (aligning with `docs/test-design-epic-3.md` P0/P1 coverage).
- [ ] **Integration with NovelBin ingestion + progress (AC 1,3)**  
  - [ ] Extend ingestion pipeline (Stories 1.2/1.3) to publish normalized metadata events or expose a service consumed by library module to keep entries in sync when book details change.  
  - [ ] Connect to progress service (Story 2.3) to populate `progressSummary` and keep library view accurate. Document interactions for future stories.
- [ ] **Reader UI – Add to library flow (AC 1–2)**  
  - [ ] Add “Add to Library” CTA to book detail view (`apps/reader-ui/src/features/library/book-detail`), reusing TanStack Query + optimistic updates.  
  - [ ] Implement state machine (Zustand store) tracking entry state (`idle`, `adding`, `success`, `duplicate`, `conflict`, `error`), with transitions (e.g., idle → adding on click, adding → success/duplicate/error on response), surface success/duplicate toasts, and provide quick actions (view library, update notes).  
  - [ ] Support offline queue: store pending adds locally and replay when network returns, following patterns from Story 2.x progress queue.
- [ ] **Library page UI (AC 3)**  
  - [ ] Create `apps/reader-ui/src/features/library/collection` components: `LibraryToolbar`, `FilterChips`, `SortDropdown`, `LibraryGrid/List`, `EmptyState`. Use Headless UI for accessible controls.  
  - [ ] Implement search debouncing, virtualization for large lists, and highlight progress/favorite states.  
  - [ ] Ensure responsive layouts per `docs/ux-design-specification.md` (breakpoints 480/768/1024/1440) and sync with design tokens defined in Story 2.1.
- [ ] **Observability & ops hooks (AC 4)**  
  - [ ] Emit metrics/logs for library operations (counts, duplicates, latency). Wire them into ops telemetry aggregator referenced in `docs/test-design-epic-3.md` (R-206).  
  - [ ] Update `docs/development-guide-webapp.md` with new env vars (e.g., `LIBRARY_MAX_BOOKS`, `LIBRARY_PAGE_SIZE_DEFAULT`), scripts, and QA instructions for seeding data.  
  - [ ] Document instrumentation expectations for future Epic 7 dashboards.
- [ ] **Testing & accessibility (AC 1–4)**  
  - [ ] Implement Playwright specs per `docs/test-design-epic-3.md`:  
    - Device A adds to library → Device B sees update within defined SLA  
    - Duplicate attempt surfaces proper messaging  
    - Library list filters/sorts correctly on mobile + desktop  
    - Axe audits ensuring cards + toolbar meet WCAG  
  - [ ] Vitest/RTL + Zustand tests for Add-to-Library store and toolbar/filter components.  
  - [ ] Integration tests for ingestion sync + progress summary once dependent services emit updates.

## Dev Notes

- **Dependencies:** Reuses ingestion outputs from Stories 1.1–1.3 and reader shell/progress contexts from Epic 2. Prepares groundwork for Story 3.2 (notes management) and Story 3.3 (preferences/export). Validate readiness of Stories 1.2/1.3/2.3 services before implementation to avoid starting on incomplete dependencies.  
- **Architecture alignment:** Follow Nx structure (backend module under `apps/reader-api/src/modules/library`, UI under `apps/reader-ui/src/features/library/*`, shared contracts in `libs/shared/api-contracts`). Adhere to response envelope + naming conventions documented in `docs/architecture.md`.  
- **Data integrity:** Unique index + optimistic concurrency mitigate R-201 duplicate/corruption risks. Keep ingestion + library data synced by referencing canonical metadata service.  
- **Performance:** Maintain <2 s add/list operations. Use indexes and limit payload size; paginate list responses and implement virtualization on UI side.  
- **Security:** All endpoints require JWT + RBAC; log hashed user IDs only. Sanitize user-provided notes/tags (even if detailed note editing belongs to Story 3.2) to prevent XSS injection in library cards.  
- **Accessibility:** Buttons, chips, and cards must be keyboard operable with ARIA labels describing book status. Provide high-contrast focus states and support reduced-motion (no jarring transitions).  
- **Testing alignment:** Tie automation plan to `docs/test-design-epic-3.md` (risks R-201/R-202/R-203). Prepare fixtures for exports/imports even if core export functionality belongs to later story; at minimum ensure library schema matches future needs.

### Project Structure Notes

- Backend:  
  - `apps/reader-api/src/modules/library/` – models, controllers, services, routes, tests  
  - `database/migrations/*` & `database/seed/library/*.ts` – schema + sample data  
  - `apps/reader-api/src/modules/library/__tests__/*.spec.ts` – Supertest + unit coverage
- Shared:  
  - `libs/shared/api-contracts/src/library/` – DTOs/Zod schemas/helpers  
  - `libs/shared/utils` – telemetry helpers reused for logging
- Frontend:  
  - `apps/reader-ui/src/features/library/book-detail/` – Add-to-library button + state  
  - `apps/reader-ui/src/features/library/collection/` – library views, filters, cards  
  - `apps/reader-ui/src/features/library/stores/useLibraryStore.ts` – optional Zustand store if necessary  
  - `apps/reader-ui-e2e/src/tests/library/library.spec.ts` – Playwright flows

### Testing Requirements

- Map to Epic 3 test design (`docs/test-design-epic-3.md`):  
  - P0 – API duplicate prevention, cross-device sync, preferences baseline hooks  
  - P1 – import schema readiness, telemetry, filtering/sorting, worker throttling (if exports triggered)  
  - Include security tests ensuring unauthorized access denied (prep for R-202).  
  - Accessibility + performance audits via Playwright + Axe + Lighthouse.  
  - Stress tests (k6 or similar) verifying pagination when library holds hundreds of entries.

## Latest Technical Information

- `@tanstack/react-query` **5.90.12** – use for add/list mutations with optimistic updates + background refresh.  
- `@tanstack/react-router` **1.141.4** – ensure `/library` route uses loaders/deferred data to hydrate quickly.  
- `zustand` **5.0.9** – optional store for UI filters with persist middleware.  
- `@headlessui/react` **2.2.9** – accessible combobox/dropdown for filters + sort controls.  
- MongoDB 7 + Mongoose 9.0.1 recommended for schema features (transactions, uniqueness).  
- Continue using Winston + @reader-suite/utils logger for structured logs.

### References

- `docs/epics.md` – Epic 3, Story 3.1 requirements  
- `docs/prd.md` – FR16–FR19, NFR1, user journeys referencing library usage  
- `docs/architecture.md` & `docs/architecture-webapp.md` – stack, structure, telemetry, response envelope  
- `docs/test-design-epic-3.md` – risk-driven test plan (R-201/R-202/R-203)  
- `docs/development-guide-webapp.md` – commands/env conventions  
- `docs/source-tree-analysis.md` – highlights missing Book model/library functionality  
- `docs/ux-design-specification.md` – layout, accessibility, component guidelines  
- Stories `1-2`, `1-3`, `2-1`, `2-2`, `2-3` – upstream context for ingestion, reader UI, progress/bookmarks

## Dev Agent Record

### Context Reference

- Story authored by Scrum Master Bob via `*create-story` workflow (YOLO mode).

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO).

### Debug Log References

- Planning artifact only; implementation logs generated during dev/testing.

### Completion Notes List

- Defined Mongo schema + upsert logic, Express routes, shared contracts, ingestion sync, reader UI flows, telemetry hooks, and test plan alignment for saving books into personal libraries.  
- Documented dependencies, architectural guardrails, and QA/ops instrumentation steps to ensure duplicates/preference drift are impossible.

### File List

- `docs/sprint-artifacts/3-1-save-books-to-personal-library.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/test-design-epic-3.md`  
- `apps/reader-api/src/modules/library/*`  
- `libs/shared/api-contracts/src/library/*`  
- `apps/reader-ui/src/features/library/book-detail/*`  
- `apps/reader-ui/src/features/library/collection/*`  
- `apps/reader-ui/src/features/library/stores/useLibraryStore.ts`  
- `apps/reader-ui-e2e/src/tests/library/library.spec.ts`  
- `database/migrations/*`, `database/seed/library/*`
