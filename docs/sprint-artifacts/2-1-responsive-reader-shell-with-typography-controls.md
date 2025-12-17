# Story 2.1: Responsive Reader Shell with Typography Controls

Status: ready-for-dev

## Story

As a reader,  
I want the reading view to be responsive with adjustable typography,  
so that I can read comfortably on any device.

## Acceptance Criteria

1. **Responsive reader shell:** Implement the reader screen using the Nx React/Vite stack (TanStack Router + Tailwind 4 + Headless UI) so that the layout adapts across breakpoints defined in `docs/prd.md` (mobile <640 px, tablet 641–1024 px, desktop >1025 px). Must include top/bottom navigation, content column, and future side panels per `docs/architecture-webapp.md`.
2. **Typography controls:** Provide UI controls for font size, line height, theme (light/dark/sepia), and spacing. Changes apply instantly, persist locally (Zustand + localStorage) and sync to the API-preference endpoint stub for future stories. Controls must be keyboard accessible, ARIA-labeled, and respect reduced-motion / high-contrast settings.
3. **Content rendering + skeleton:** Consume chapter data from Story 1.3’s API (via TanStack Query). Show loading skeletons and graceful fallbacks for stale/error states using shared response envelopes. Ensure content area renders sanitized HTML with focusable anchors, retains selection, and integrates with future TTS/IPA overlays.
4. **Accessibility + UX compliance:** Follow WCAG 2.1 AA: focus outlines, ARIA descriptions for controls, accessible contrast themes, support keyboard navigation (tab order, skip links) and screen-reader friendly headings. Use UX requirements documented in `docs/prd.md` and `docs/architecture-webapp.md`.
5. **Testing + telemetry:** Add unit/component tests (Vitest/RTL) for state management and control interactions, Playwright e2e tests for breakpoint layouts + keyboard navigation, and analytics logging hooks for typography toggles (reuse telemetry patterns from Story 1.1 search). Instrument error/success events for ops dashboards per architecture guidance.

## Tasks / Subtasks

- [ ] **Layout + routing (AC 1)**  
  - [ ] Create `apps/reader-ui/src/features/reader/shell` route with TanStack Router, loading chapter data from TanStack Query based on route params (`/reader/:bookSlug/:chapterId`).  
  - [ ] Implement responsive layout (content column, utility bar) using Tailwind 4 tokens and CSS grid/flex patterns described in `docs/architecture-webapp.md`. Include mobile bottom nav + desktop left rail placeholders for future IPA/TTS components.  
  - [ ] Add skeleton loaders + empty/error states aligned with design spec.
- [ ] **Typography controls + state (AC 2)**  
  - [ ] Build control panel component (font size slider, line-height stepper, theme toggle, spacing toggle) using Headless UI for accessibility.  
  - [ ] Manage state with a dedicated Zustand store (e.g., `useReaderSettingsStore`) that syncs to localStorage and emits events for analytics.  
  - [ ] Prepare hooks to read/write preferences from API endpoints (stub for now) so future stories can persist server-side.  
  - [ ] Ensure CSS variables update in real time, with min/max boundaries defined in PRD.
- [ ] **Chapter rendering integration (AC 3)**  
  - [ ] Hook TanStack Query to `GET /api/chapters/:id` (Story 1.3) with caching, stale-state messaging, and correlationId logging.  
  - [ ] Render sanitized chapter HTML (already sanitized server-side) inside a component that maintains scroll position on refetch, supports selection, and leaves hooks for IPA/TTS overlays.  
  - [ ] Provide fallback UI when data is stale/unavailable, mirroring the user messaging defined in Story 1.3.
- [ ] **Accessibility + UX polish (AC 4)**  
  - [ ] Add ARIA labels, keyboard shortcuts, focus traps, and skip links. Validate color contrast for each theme and supply reduced-motion variants for animations.  
  - [ ] Ensure typography controls support keyboard adjustments (arrow keys, space/enter).  
  - [ ] Document compliance notes in `docs/development-guide-webapp.md`.
- [ ] **Testing + telemetry (AC 5)**  
  - [ ] Write Vitest/RTL unit tests for the typography store, control components, and layout breakpoints (snapshot/class assertions).  
  - [ ] Add Playwright specs covering mobile/desktop layouts, keyboard navigation, and persistence of typography settings.  
  - [ ] Instrument analytics/logging events for control usage (matching Story 1.1’s telemetry format) and ensure correlationId propagation when fetching chapters.  
  - [ ] Update documentation for QA runbooks and add any necessary test fixtures.

## Developer Context

- **Purpose:** This story kicks off Epic 2 (Immersive Reading Experience) by establishing the shared reader shell and typography personalization. It depends on Epic 1’s ingestion work (Stories 1.2 and 1.3) supplying chapter data and reliability.  
- **Users:** Readers on mobile/desktop; future features (bookmarks, resume, IPA/TTS) build on this layout.  
- **Operational Considerations:** Align with architecture’s Nx structure, ensure UI state and API interactions follow the project’s response envelope conventions, and keep instrumentation ready for ops dashboards.  
- **Interfaces:** Chapter content from `/api/chapters/:id`, upcoming preference endpoints, and future sockets for live sync (Epic 6).  
- **Constraints:** Must use mandated stack—React 18, Vite, Tailwind 4, TanStack Query/Router, Zustand, Headless UI—per `docs/architecture.md`. Avoid bespoke CSS frameworks or ad hoc state solutions.

## Technical Requirements

- React route should live under `apps/reader-ui/src/features/reader`, leveraging TanStack Router loader to fetch chapter metadata.  
- Responsive breakpoints must reflect PRD (mobile <640 px, tablet 641–1024 px, desktop >1025 px). Use Tailwind theme tokens defined in architecture doc (Aurora palette, contrast tokens).  
- Typography store: track `fontSize`, `lineHeight`, `theme`, `spacing`, `serifToggle` (if needed). Provide actions `setFontSize`, `incrementFontSize`, `setTheme`, etc., and persist via `persist` middleware to localStorage.  
- Controls: maintain ARIA attributes, `aria-valuenow/min/max`, descriptions referencing WAI-ARIA recommendations. Include keyboard shortcuts (e.g., `Ctrl+=`, `Ctrl+-`).  
- Chapter display: wrap sanitized HTML in a component using `dangerouslySetInnerHTML` with trusted data; ensure container handles overflow, supports scroll restoration, and exposes anchors for quick navigation. Keep `data-correlation-id` attribute for telemetry.  
- Error states: unify with architecture’s envelope—display `error.message`, show `Retry` button that triggers refetch, and log correlation IDs to console for debugging.  
- Analytics: reuse telemetry helper from Story 1.1 (search) to emit events like `reader.typography.change`.  
- Future integration: leave hooks for bookmarks, IPA overlays, and TTS controls described in `docs/architecture-webapp.md`. Document extension points.

## Architecture Compliance Guardrails

- Follow Nx structure:  
  - UI code in `apps/reader-ui/src/features/reader`.  
  - Shared hooks or stores in `libs/shared/ui` or `libs/library`.  
  - State store tags enforce no direct cross-feature imports.  
- Use Tailwind 4 design tokens and CSS variables defined in architecture doc; avoid ad hoc inline styles.  
- Keep response handling aligned with backend envelope and correlate errors to ops logging.  
- Prepare for server-driven theming (per architecture doc) by isolating theme variables.  
- Include documentation updates if new env vars or configuration toggles are introduced.

## Library & Framework Requirements

- React 18 (strict mode), Vite bundler, Tailwind 4.1, Headless UI components, TanStack Query 5.x, TanStack Router 1.141+, Zustand for state, and React Testing Library + Vitest for unit tests.  
- Playwright 1.57 for responsive/e2e tests.  
- No introduction of new UI frameworks or CSS libraries unless approved via architecture change.

## File & Code Structure Requirements

- Main components:  
  - `ReaderShell.tsx` – layout + sub-components.  
  - `TypographyControls.tsx` – accessible controls.  
  - `useReaderSettingsStore.ts` – Zustand store.  
  - `ChapterContent.tsx` – sanitized HTML renderer.  
  - `Skeleton.tsx` and `ErrorState.tsx` – shared states.  
- Expose shared hooks under `libs/library/data-access` if other features need them.  
- Keep tests near components (`*.spec.tsx`).  
- Document usage in `docs/development-guide-webapp.md` under “Reader UI” section.

## Testing Requirements

- Vitest/RTL: cover typography store (initial state, persistence, actions), control component interactions, and layout snapshots for breakpoints.  
- Playwright: run responsive tests (mobile/desktop viewports) verifying layout repositioning, control functionality, keyboard navigation, and persisted settings.  
- Integration tests for API consumption can mock fetch responses using MSW or TanStack Query test utils.  
- Accessibility tests: run `@axe-core/playwright` (or equivalent) to catch WCAG regressions.  
- Telemetry verification: ensure control usage emits events with correlation IDs (unit tests for logging helper).  
- Add QA instructions referencing PRD success metrics (<2 s load, responsive behavior).

## Previous Story Intelligence

- Story 1.1 (search) introduced telemetry, caching patterns, and responsive cards—reuse its analytics conventions + design tokens.  
- Story 1.2/1.3 deliver book metadata + chapter content; this story consumes their APIs. Ensure fallback behavior matches their error messaging to avoid confusion.  
- Story 1.0 established Nx workspace tooling—adhere to generated lint/test targets and dependency graph constraints.

## Git Intelligence Summary

- Git history unavailable in current workspace. Follow documented conventions for commit messages and ensure Nx graph targets (build/test/lint) are updated when adding new libs/components.

## Latest Technical Information

- Tailwind 4 introduces CSS variable-powered theming; leverage this instead of manual color definitions.  
- TanStack Router 1.141+ supports route loaders + lazy components—use loaders for chapter data and `defer` for streaming states when ready.  
- Zustand persist middleware now supports versioning; set `version` to handle future schema changes for typography settings.  
- Headless UI recently updated focus management—upgrade to latest minor if needed to ensure accessible dialogs/menus.  
- `@axe-core/playwright` can automate accessibility checks; include it in the e2e suite.

## Project Context Reference

- `docs/epics.md` – Epic 2 Story 2.1 description & ACs.  
- `docs/prd.md` – Responsive design, performance targets, accessibility expectations.  
- `docs/architecture.md` & `docs/architecture-webapp.md` – Nx structure, UI stack mandates, telemetry/observability patterns.  
- `docs/api-contracts-webapp.md` – Chapter API response envelope.  
- `docs/source-tree-analysis.md` – Current backend state and missing components for reference.  
- `docs/development-guide-webapp.md` – development workflow instructions to update with new UI steps.  
- `docs/sprint-artifacts/1-3-chapter-retrieval-with-retry-logging.md` – upstream API contract and reliability guardrails driving this UI story.

## Dev Agent Record

### Context Reference

- Created by Scrum Master Bob via `*create-story` workflow, referencing epics/PRD/architecture/test artefacts. Attach this file when running `dev-story`.

### Agent Model Used

- Scrum Master Bob (create-story workflow, YOLO mode).

### Debug Log References

- Planning-only story; runtime logs will be produced during UI development/testing.

### Completion Notes List

- Draft derived entirely from authoritative docs (no additional elicitation required). Highlights dependencies on Stories 1.2/1.3 and provides detailed implementation/testing guidance.

### File List

- `docs/sprint-artifacts/2-1-responsive-reader-shell-with-typography-controls.md`
