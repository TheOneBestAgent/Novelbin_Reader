# Story 3.2: Manage Library Entries and Notes

Status: ready-for-dev

## Story

As a reader,  
I want to manage library entries and annotations,  
so that I can keep my collection organized across devices.

## Acceptance Criteria

1. **Edit metadata (notes, tags, categories, favorite)**  
   - Given a library entry exists, when the reader updates notes, tags, favorite toggle, or custom categories (desktop/mobile) the UI applies changes instantly, persists them through the backend within 2 seconds (PRD NFR1), and confirms via toast + visual state.  
   - Notes support Markdown subset (bold, italic, bullet) and are sanitized server-side to prevent XSS. Versioning ensures simultaneous edits prompt conflict resolution (409) with latest payload.
2. **Delete and bulk actions**  
   - Given a reader selects one or more entries, when they delete or bulk-update tags the backend removes or updates records atomically, updates progress/bookmark references (leave ingest data intact), and the UI reflects changes without full reload.  
   - Deleting confirms via modal, supports keyboard accessibility, and removes associated notes while preserving shared book metadata. Undo is available for 10 seconds using optimistic cache snapshot.
3. **Filter/search/sort responsiveness**  
   - Library view supports instant search, favorite filter, tag/category chips, and sorting (Recently Added, Recently Read, A–Z). Queries run client-side when data set < page size, else call `/api/library?filter=` endpoints with pagination.  
   - Results update in place on desktop/tablet/mobile, maintain focus order, and show resilient empty/failure states. Filtering interacts with bookmarks/progress metadata from Story 2.x.
4. **Observability + security**  
   - All mutations emit structured logs + metrics (`library.update`, `library.delete`, `library.bulk`) with hashed userId/correlationId.  
   - Authorization enforced (JWT + RBAC), payloads validated via shared Zod schemas, and rate limits prevent abuse (align with R-202/R-203 mitigation). Accessibility audits (Axe) record zero critical issues for editor modal, filter toolbar, and batch actions.

## Tasks / Subtasks

- [ ] **Backend: update/notes API (AC 1–4)**  
  - [ ] Extend `apps/reader-api/src/modules/library` with `PATCH /api/library/:bookId` (notes/tags/favorite/categories) and `POST /api/library/bulk` (delete/update).  
  - [ ] Update `library-entry.model.ts` to include `notesMarkdown`, `notesHtml`, `tags[]`, `categories[]`, `favorite`, `updatedBy`, `version`. Add text index for search.  
  - [ ] Implement service methods with optimistic concurrency (version increments), Markdown → sanitized HTML conversion using `sanitize-html@^2.11.0`, and atomic bulk operations (Mongoose transactions with session handling, retry logic for transient errors, rollback on partial failures).  
  - [ ] Update `libs/shared/api-contracts/src/library` with DTOs + validation; document endpoints in `docs/api-contracts-webapp.md`. Define error constants in shared utils (e.g., `LIBRARY_CONFLICT: "Simultaneous edit detected"`).  
  - [ ] Add Supertest/Vitest suites covering edit, delete, bulk, conflict handling, sanitization, and rate limiting.
- [ ] **UI: entry detail + editor (AC 1)**  
  - [ ] Build `LibraryEntryDrawer` / `NotesEditor` components in `apps/reader-ui/src/features/library/entry` using Headless UI dialog + `@tiptap/react@^2.6.6` with extensions for bold, italic, bullet lists.  
  - [ ] Integrate with Zustand store for editor state + optimistic updates, reuse TanStack Query 5.90.12 mutations.  
  - [ ] Provide tag chips, category selectors, favorite toggle, Markdown toolbar, and conflict resolution UI (modal with "Latest timestamp from Device X or keep current?" options). Add ARIA live regions for real-time feedback, focus trapping, and keyboard shortcuts.  
  - [ ] Ensure keyboard/focus management per `docs/ux-design-specification.md`.
- [ ] **UI: bulk + filters (AC 2–3)**  
  - [ ] Enhance library grid/list with selection mode, filter toolbar, search input, sort dropdowns, and tag/category chips.  
  - [ ] Add virtualization with `react-window` for large lists (>1000 entries), responsive layout adjustments per breakpoints, offline states, and "undo delete" snackbars. Use TanStack Query pagination with `pageSize: 50` and cursor-based pagination.  
  - [ ] Wire filter state to URL params via TanStack Router 1.141.4 for shareable views.
- [ ] **Integration: bookmarks/progress + telemetry (AC 3–4)**  
  - [ ] Ensure deleted entries keep bookmarks/progress data accessible (only library entry removed). Document behavior in `docs/development-guide-webapp.md`.  
  - [ ] Emit analytics events (`library.note.updated`, `library.bulk.deleted`) through telemetry helper so ops dashboards (future Epic 7) can track usage.
- [ ] **Testing + QA alignment (AC 1–4)**  
  - [ ] Follow `docs/test-design-epic-3.md`: Playwright suite verifying edit/delete/sync flows across devices, Axe audits on editor/filter UI, k6 stress tests for bulk operations.  
  - [ ] Unit tests for Markdown sanitizer, Zustand editor store, and filter state machine.  
  - [ ] Update QA fixtures/seeds with tags + notes for multi-device tests.

## Dev Notes

- **Dependencies:** Builds on Story 3.1 (reuse upsert logic, unique index patterns, error codes). Uses Stories 2.2–2.3 for bookmarks/progress. Ensures notes/tags persist for Story 3.3 export.  
- **Architecture alignment:** Backend in `apps/reader-api/src/modules/library`; UI in `apps/reader-ui/src/features/library`. Shared contracts + telemetry per `docs/architecture.md`.  
- **Data integrity:** Unique constraints + versioning mitigate R-201; sanitization with `sanitize-html@^2.11.0` prevents R-202.  
- **Performance:** Edits <2s, debounced autosave, Markdown preview limits. Bulk ops use pagination to avoid timeouts.  
- **Accessibility:** Editor dialog keyboard accessible, ARIA live regions, focus trapping, reduced-motion respect.  
- **Observability:** Logging/metrics for ops dashboards; correlationId in UI logs.

### Project Structure Notes

- Backend: `apps/reader-api/src/modules/library/{library.routes.ts, library.controller.ts, library.service.ts, library-entry.model.ts, __tests__/}` plus migrations/seeds.  
- Shared: `libs/shared/api-contracts/src/library/` (DTOs, validators), `libs/shared/utils/sanitizers`.  
- Frontend:  
  - `apps/reader-ui/src/features/library/entry/*` (drawer/editor components, stores)  
  - `apps/reader-ui/src/features/library/collection/*` (toolbar, filters, bulk actions)  
  - `apps/reader-ui-e2e/src/tests/library/manage-library.spec.ts`

### Testing Requirements

- P0 (per `docs/test-design-epic-3.md`): API idempotent updates, cross-device sync of edits, favorite toggle persistence, bulk delete correctness.  
- P1: Import/export readiness (notes schema), ops telemetry endpoints, filter/sort accuracy, worker throttling (if export job triggered).  
- Axe + Playwright coverage for editor/filter UI, Vitest for Markdown sanitizer + stores, Supertest for API operations, k6/perf tests for bulk flows.

## Latest Technical Information

- `@tanstack/react-query` 5.90.12 – optimistic mutations, background refetch.  
- `@tanstack/react-router` 1.141.4 – route loaders + URL state for filters.  
- `zustand` 5.0.9 – editor state persistence + undo stack.  
- `@headlessui/react` 2.2.9 – dialog/menu components for editor + bulk actions.  
- Markdown sanitization: `sanitize-html@^2.11.0` with allowed tags `['b', 'i', 'ul', 'li', 'p']` and attributes `{}` to prevent XSS.  
- Markdown editor: `@tiptap/react@^2.6.6` with extensions for bold, italic, bullet lists.  
- MongoDB 7 + Mongoose 9 for transactions + versioning.

### References

- `docs/epics.md` – Story 3.2 requirements  
- `docs/prd.md` – FR16–FR19, NFR1  
- `docs/architecture.md` & `docs/architecture-webapp.md` – stack conventions  
- `docs/ux-design-specification.md` – library UX + accessibility patterns  
- `docs/test-design-epic-3.md` – risk-driven coverage (R-201 to R-206)  
- `docs/development-guide-webapp.md` – dev workflow updates  
- `docs/sprint-artifacts/3-1-save-books-to-personal-library.md` – upstream context  
- `docs/source-tree-analysis.md` – current backend gaps (library missing)

## Dev Agent Record

### Context Reference

- Story drafted via `*create-story` workflow (Scrum Master Bob, YOLO mode).

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO).

### Debug Log References

- Planning artifact only.

### Completion Notes List

- Added detailed spec for editing/deleting library entries, notes, tags, filters, backend schemas, UI flows, telemetry, and testing strategy to ensure organized personal libraries without duplicates or security issues.

### File List

- `docs/sprint-artifacts/3-2-manage-library-entries-and-notes.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/test-design-epic-3.md`  
- `apps/reader-api/src/modules/library/*`  
- `libs/shared/api-contracts/src/library/*`  
- `apps/reader-ui/src/features/library/entry/*`  
- `apps/reader-ui/src/features/library/collection/*`  
- `apps/reader-ui/src/features/library/stores/*`  
- `apps/reader-ui-e2e/src/tests/library/manage-library.spec.ts`  
- `database/migrations/*`, `database/seed/library/*`
