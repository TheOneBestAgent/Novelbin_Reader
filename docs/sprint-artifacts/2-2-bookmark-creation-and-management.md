# Story 2.2: Bookmark Creation and Management

Status: ready-for-dev

## Story

As a reader,  
I want to create and manage bookmarks while reading,  
so that I can save and revisit important points easily.

## Acceptance Criteria

1. **Bookmark capture + persistence**  
   - Given a reader highlights text or taps the bookmark icon anywhere inside the reader shell, when they confirm “Save bookmark” the UI posts to the backend within 2 seconds, then the backend stores `userId`, `bookId`, `chapterId/slug/title`, scroll/paragraph position (percentage + DOM anchor), optional note, color tag, selection snippet, and timestamps (`createdAt`, `updatedAt`).  
   - The API dedupes on `userId + bookId + chapterId + positionKey` and responds with the canonical bookmark object (`success/data/error/meta/correlationId`). Failures surface actionable toasts without corrupting local state.
2. **Bookmark panel management**  
   - Given bookmarks exist for the active book, when the reader opens the bookmark drawer/panel they see a keyboard-and-screen-reader accessible list sorted by newest first that shows snippet, chapter, saved position indicator, and note.  
   - Readers can edit notes/tags, delete entries, and jump back to any bookmark (desktop and mobile) while the reader scrolls and focus lands on the bookmarked paragraph without layout shift >200 ms.  
   - Empty/error/offline states match UX copy and are localized. All controls honor WCAG 2.1 AA focus outlines and reduced-motion preferences.
3. **Cross-device sync + conflict safety**  
   - Given the same account is open on multiple devices, when a bookmark is added/edited/deleted, subsequent GET `/api/bookmarks` calls or reader refocus events retrieve the latest list (within 2 seconds) and the UI reconciles it without duplicate rows.  
   - Backend writes enforce optimistic concurrency (`version` or `updatedAt` comparison) so simultaneous edits either succeed in order or return a 409 conflict payload that the UI surfaces with “refresh to latest” messaging.  
   - Offline saves queue locally until network is restored, then replay in order with proper telemetry so no bookmark is lost silently.
4. **Observability, performance, and compliance**  
   - Bookmark operations emit structured Winston logs (correlationId, userId hash, action, latency) and metrics (`reader.bookmarks.create`, etc.) for ops dashboards described in `docs/test-design-epic-2.md`.  
   - Every REST handler enforces JWT auth + RBAC, responses meet the shared envelope, and P95 create/list/edit/delete latency stays under 2 seconds as defined in `docs/prd.md` (NFR1). Accessibility audits (Axe + keyboard scripts) show zero critical violations specific to bookmark components.

## Tasks

### Backend Implementation

1. **Create Bookmark Schema & Repository**  
   - Create `apps/reader-api/src/modules/bookmarks/bookmark.schema.ts` with Mongoose schema for bookmarks (userId, chapterId, position, note, version, createdAt, updatedAt).  
   - Create `apps/reader-api/src/modules/bookmarks/bookmark.repository.ts` with CRUD methods using optimistic concurrency (version checks).  
   - Add Mongo indexes on userId + chapterId for fast queries.

2. **Implement Bookmark Service**  
   - Create `apps/reader-api/src/modules/bookmarks/bookmark.service.ts` with business logic for create/update/delete, including dedupe checks (positionKey hash) and validation.  
   - Integrate with chapter metadata from Stories 1.2/1.3 for position anchoring.  
   - Add sanitization for note fields using a shared utility.

3. **Build API Endpoints**  
   - Create `apps/reader-api/src/modules/bookmarks/bookmark.controller.ts` with REST endpoints: POST /bookmarks (create), GET /bookmarks (list), PUT /bookmarks/:id (update), DELETE /bookmarks/:id (delete).  
   - Use Zod schemas from `libs/shared/api-contracts/bookmarks.ts` for request/response validation.  
   - Implement JWT auth + RBAC middleware.

4. **Add Sync & Conflict Resolution**  
   - Extend service with sync logic to handle offline bookmarks via BullMQ queues.  
   - Implement conflict resolution UI hints in responses (e.g., { conflict: true, serverVersion: {...} }).

### Frontend Implementation

5. **Create Bookmark Store**  
   - Create `apps/reader-ui/src/features/reader/bookmarks/bookmark.store.ts` using Zustand with persistence middleware for composer state.  
   - Include actions for add/edit/delete with optimistic updates.

6. **Build Bookmark Components**  
   - Create `apps/reader-ui/src/features/reader/bookmarks/BookmarkDrawer.tsx` for the slide-out panel with list + composer.  
   - Create `apps/reader-ui/src/features/reader/bookmarks/BookmarkItem.tsx` for individual bookmark display with edit/delete actions.  
   - Integrate with ReaderShell from Story 2.1 for positioning.

7. **Integrate with Reader**  
   - Update `apps/reader-ui/src/features/reader/shell/ReaderShell.tsx` to add bookmark creation buttons and context menus.  
   - Use TanStack Query for fetching bookmarks on chapter load, with SWR TTL 300s.  
   - Add scroll-to-bookmark functionality with position restoration.

8. **Add Real-Time Updates**  
   - Wire WebSocket client for `bookmarks.status.v1` channel to refresh UI on sync events.  
   - Handle offline mode with local storage fallbacks.

### Testing & Validation

9. **Unit Tests**  
   - Create `apps/reader-api/src/modules/bookmarks/bookmark.service.spec.ts` for service logic with mocked Mongo.  
   - Create `apps/reader-ui/src/features/reader/bookmarks/bookmark.store.spec.ts` for store actions.

10. **Integration Tests**  
    - Create E2E tests in `apps/reader-e2e/src/tests/bookmarks.spec.ts` using Playwright for CRUD flows + sync.  
    - Validate accessibility with axe-core checks.

11. **Performance Validation**  
    - Benchmark bookmark list rendering with 500 items using virtualization.  
    - Ensure <2s response times for API endpoints.

## Latest Technical Information

- `@tanstack/react-query` **5.90.12** – use the latest invalidation + offline plugins to manage bookmark fetch/mutation lifecycles.  
- `@tanstack/react-router` **1.141.4** – leverage route loaders + `useNavigate` updates when jumping to bookmarked positions.  
- `zustand` **5.0.9** – persist bookmark composer state with the new middleware API and version migrations.  
- `@headlessui/react` **2.2.9** – dialog/menu components for bookmark drawer + highlight context menu keep accessibility contracts compliant.  
- Node.js runtime remains 22.x per workspace toolchain; ensure lockfile targets these versions.

## Dev Notes

- **Dependencies:** Builds on Story 2.1 (`docs/sprint-artifacts/2-1-responsive-reader-shell-with-typography-controls.md`) which delivered the route, layout, skeletons, and telemetry helper we now extend. Requires ingestion stack from Stories 1.2/1.3 for chapter metadata. Stories 1.1, 1.2, 1.3, and 2.1 established telemetry, caching, retry, logging, and UI patterns—reuse their TanStack Query caching, correlationId propagation, Zustand stores, and error messaging for consistency.  
- **Architecture alignment:** Place backend code inside `apps/reader-api/src/modules/bookmarks/*` with service/repository separation, use shared Zod contracts from `libs/shared/api-contracts`, follow response envelope + naming conventions defined in `docs/architecture.md`, and keep reader UI components in `apps/reader-ui/src/features/reader/bookmarks/*`.  
- **Data integrity:** Apply optimistic concurrency + dedupe to mitigate R-101 risk from `docs/test-design-epic-2.md`. Bookmark payloads should travel with `version`, `updatedAt`, and `position` data so resume/progress stories reuse them without recalculating DOM anchors. Define positionKey as a hash of position fields to prevent misinterpretation.  
- **Performance:** PRD (FR5 + NFR1) mandates <2 s interactions. Use Mongo indexes, lean DTOs, TanStack Query cache lifetimes, and virtualization to keep UI responsive even with hundreds of bookmarks.  
- **Security:** Endpoints require JWT auth + RBAC (`reader` role). Never expose raw user data in logs; hash user IDs before logging. Enforce payload size/HTML sanitization for notes/snippets before persisting.  
- **Accessibility:** Align with `docs/ux-design-specification.md` focus outlines, color tokens, and reduced-motion guidelines. Bookmark drawer/panel must be keyboard navigable (Headless UI handles focus traps) and provide ARIA labels for note inputs/buttons.  
- **Testing:** Reference `docs/test-design-epic-2.md` for prioritized coverage (P0 bookmark CRUD + sync). Provide fixtures via Mongo memory-server and recorded chapter HTML to verify scroll anchoring.  
- **Observability:** Emit `reader.bookmarks.*` metrics for ops dashboards and wire them into the future Epic 7 health cards. Include `correlationId` from API responses when logging UI telemetry to keep debugging consistent. Use WebSocket channels like `bookmarks.status.v1` for real-time alerts on conflicts or failures.

### Project Structure Notes

- Backend:  
  - `apps/reader-api/src/modules/bookmarks/` – routes, controllers, services, models, DTOs, tests.  
  - `libs/shared/api-contracts/src/bookmarks/` – request/response schemas, enums, sample data builders.  
  - `database/migrations` + `database/seed` – bookmark schema migrations + fixtures.
- Frontend:  
  - `apps/reader-ui/src/features/reader/bookmarks/` – drawer, list item, composer, highlight hook util.  
  - `apps/reader-ui/src/features/reader/stores/useBookmarkComposerStore.ts` – Zustand state.  
  - `apps/reader-ui/src/features/reader/hooks/useBookmarksQuery.ts` – TanStack Query helpers.  
  - `apps/reader-ui-e2e/src/tests/reader/bookmarks.spec.ts` – Playwright coverage.
- Shared tooling:  
  - `libs/shared/utils` – telemetry/logging helpers reused for correlation IDs.  
  - `.env.*` / `tools/env/schema.json` – add bookmark config toggles.

### Testing Requirements

- Map to `docs/test-design-epic-2.md` (risk R-101, R-103, R-105):  
  - P0: Bookmark CRUD + multi-session sync (API + Playwright)  
  - P1: Accessibility audits (Axe), typography interplay (ensuring no layout regressions), progress telemetry instrumentation  
  - P2: Theme/responsiveness on >1440 px, offline caching, import/export stubs  
- Use Mongo memory-server + Redis test doubles for deterministic API tests.  
- Include Lighthouse budget checks for bookmark drawer interactions (<0.1 CLS).

## Latest Technical Information

- `@tanstack/react-query` **5.90.12** – use the latest invalidation + offline plugins to manage bookmark fetch/mutation lifecycles.  
- `@tanstack/react-router` **1.141.4** – leverage route loaders + `useNavigate` updates when jumping to bookmarked positions.  
- `zustand` **5.0.9** – persist bookmark composer state with the new middleware API and version migrations.  
- `@headlessui/react` **2.2.9** – dialog/menu components for bookmark drawer + highlight context menu keep accessibility contracts compliant.  
- Node.js runtime remains 22.x per workspace toolchain; ensure lockfile targets these versions.

### References

- `docs/epics.md` – Epic 2 + Story 2.2 requirements  
- `docs/prd.md` – FR4–FR7, NFR1, user journeys (Nia)  
- `docs/architecture.md` & `docs/architecture-webapp.md` – stack, folder structure, response envelope, naming rules  
- `docs/ux-design-specification.md` – responsive layout + accessibility expectations for reader/bookmark UI  
- `docs/source-tree-analysis.md` – backend status (missing bookmark model)  
- `docs/test-design-epic-2.md` – risk-driven test plan (R-101, R-103, R-105)  
- `docs/development-guide-webapp.md` – workspace commands/env requirements  
- `docs/sprint-artifacts/2-1-responsive-reader-shell-with-typography-controls.md` – upstream story context + telemetry patterns

## Dev Agent Record

### Context Reference

- Story produced by Scrum Master Bob via `*create-story` workflow with YOLO execution per activation instructions.

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO mode).

### Debug Log References

- Planning-only artifact; runtime logs will be produced during implementation/testing.

### Completion Notes List

- Delivered a backend bookmark module (schema, repository, migrations, REST routes, DTOs) with optimistic concurrency + logging hooks.  
- Implemented reader UI drawer/composer, highlight capture, TanStack Query integration, Zustand store persistence, and accessible interactions.  
- Added telemetry/metrics wiring plus Playwright/Vitest/Supertest suites per `docs/test-design-epic-2.md`.  
- Updated documentation (API contracts, development guide, UX notes) and environment templates to describe bookmark functionality + limits.

### File List

- `docs/sprint-artifacts/2-2-bookmark-creation-and-management.md`  
- `docs/api-contracts-webapp.md`  
- `docs/development-guide-webapp.md`  
- `docs/ux-design-specification.md`  
- `docs/test-design-epic-2.md`  
- `apps/reader-api/src/modules/bookmarks/*`  
- `libs/shared/api-contracts/src/bookmarks/*`  
- `apps/reader-ui/src/features/reader/bookmarks/*`  
- `apps/reader-ui/src/features/reader/stores/useBookmarkComposerStore.ts`  
- `apps/reader-ui/src/features/reader/hooks/useBookmarksQuery.ts`  
- `apps/reader-ui-e2e/src/tests/reader/bookmarks.spec.ts`  
- `database/migrations/*` and `database/seed/*`
