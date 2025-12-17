---
stepsCompleted:
- 1
- 2
- 3
inputDocuments:
- /Users/darvondoom/Ereader_Tts_Webapp/docs/prd.md
- /Users/darvondoom/Ereader_Tts_Webapp/docs/architecture.md
- /Users/darvondoom/Ereader_Tts_Webapp/docs/ux-design-specification.md
---

# Ereader_Tts_Webapp - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for Ereader_Tts_Webapp, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: Readers can search NovelBin titles by keyword and see results with cover/metadata.  
FR2: Readers can open a book and fetch chapters from NovelBin without manual scraping.  
FR3: The system retries and logs NovelBin fetch failures, surfacing status to admins.  
FR4: Readers can open a chapter in the web reader with adjustable typography and line spacing.  
FR5: Readers can create, edit, and remove bookmarks or reading progress markers.  
FR6: Readers can resume reading from the last saved position across devices.  
FR7: The UI adapts responsively (mobile/tablet/desktop) without breaking core controls.  
FR8: Readers can start/pause TTS playback for any chapter segment.  
FR9: Readers can adjust voice, pitch, and speed; the TTS engine respects those selections.  
FR10: Readers receive UI feedback if TTS is processing, playing, or encounters an error.  
FR11: Admins can configure available TTS voices and underlying service credentials.  
FR12: Readers can toggle IPA overlays for highlighted words to view phonetic spelling.  
FR13: Readers can play an IPA-driven pronunciation snippet for selected terms.  
FR14: The system injects IPA metadata into TTS streams so pronunciation matches multilingual content.  
FR15: Admins can manage IPA dictionaries or add custom overrides for specific words.  
FR16: Readers can save books to a personal library with metadata (title, author, cover).  
FR17: Readers can view and manage saved books (remove, sort, annotate).  
FR18: Readers can set TTS/IPA preferences (default voice, pitch, speed, languages) that persist.  
FR19: Readers can export or import their library data for backup.  
FR20: Readers see live updates when new chapters are fetched or another device changes progress.  
FR21: Readers receive notifications if long-running TTS jobs complete while they browse elsewhere.  
FR22: The system gracefully falls back (polling/manual refresh) if real-time connection drops.  
FR23: Admins can deploy or restart the app with Docker commands and view container health status.  
FR24: Admins can run automated smoke tests (book fetch, TTS, IPA) from an ops console.  
FR25: Admins can configure environment variables (API keys, NovelBin settings) through a secure interface.  
FR26: Support users can view structured logs and filter by subsystem (NovelBin, TTS, IPA).  
FR27: Support users can trigger diagnostic actions (e.g., re-run TTS test, re-fetch a chapter) from the console.  
FR28: Support users receive alerts when critical services (TTS/IPA) fail or exceed error thresholds.  
FR29: Users authenticate with secure credentials before accessing the reader or admin tools.  
FR30: Roles separate reader, admin, and support capabilities to prevent unauthorized actions.

### NonFunctional Requirements

NFR1: Search, chapter load, and bookmark operations should complete within 2 seconds for typical NovelBin titles.  
NFR2: TTS control changes must reflect in playback within 300 ms to maintain responsive feel.  
NFR3: Real-time sync events should propagate to active clients within 1 second, with fallback polling every 30 seconds when sockets drop.  
NFR4: All API traffic uses HTTPS with encrypted secrets (NovelBin keys, TTS credentials) stored at rest.  
NFR5: JWT access tokens expire within 24 hours and require re-authentication for refresh.  
NFR6: Role-based access control ensures admin/support capabilities are isolated from reader accounts.  
NFR7: Docker stack must support at least 50 concurrent readers and 10 simultaneous TTS jobs without >10% performance degradation.  
NFR8: System must scale horizontally via additional containers with configuration externalized into environment variables.  
NFR9: Reader UI conforms to WCAG 2.1 AA (keyboard navigation, ARIA labels, scalable fonts, high contrast).  
NFR10: IPA/TTS outputs require text equivalents; all controls must be operable via keyboard and assistive tech.  
NFR11: Each container exposes a health endpoint for Compose/monitoring to auto-restart unhealthy services.  
NFR12: Structured logs include correlation IDs for NovelBin, TTS, and IPA subsystems.  
NFR13: Critical failures (e.g., TTS engine down) trigger alerts to admins/support within 5 minutes.

### Additional Requirements

- MUST initialize the Nx workspace using `npx create-nx-workspace@22.2.6 reader-suite ...` and generate `reader-ui` (React/Vite/Tailwind) plus `reader-api` (Express/esbuild) apps before implementation.
- All services deploy via Docker Compose with Traefik reverse proxy, MongoDB 7, Redis 8.4, TTS worker, and optional ops console containers; GitHub Actions builds images prior to deployment.
- Shared Zod schemas in Nx libs drive both Mongoose models and OpenAPI 3.1 definitions; REST responses must use `{ success, data, error, meta, correlationId }`.
- Real-time channel implemented via WebSockets with event names `domain.event.v1`; BullMQ/Redis drives long-running TTS/IPA jobs and NovelBin ingestion retries.
- Security stack includes jose 6.1.3 JWT signing, Helmet 7, `express-rate-limit`, `csurf`, `hpp`, Docker secrets for sensitive env vars, and Traefik-terminated TLS.
- Frontend architecture mandates TanStack Query, TanStack Router 1.141.x, Zustand stores, Headless UI + Tailwind 4.1, Worklets/Web Workers for IPA parsing, and React Testing Library + Vitest + Playwright 1.57.
- UX requires responsive breakpoints at 480/768/1024/1440 px, mobile-first layouts, bottom navigation on mobile, Aurora Play Console controls, IPA Insight Bubble, Docker Health Card, and Voice Command Prompt components.
- Accessibility expectations include WCAG 2.1 AA contrast, focus outlines, ARIA descriptions for IPA bubbles, voice-control fallbacks, and respect for reduced-motion/high-contrast OS settings.
- Observability includes `/health` endpoints, structured logs with correlation IDs, optional Prometheus/Grafana/Loki bundle, and smoke-test scripts for NovelBin, TTS, and IPA flows.
- Deployment scripts must handle migrate-mongo migrations, seed data, and queue initialization before exposing the service.

### FR Coverage Map

FR1: Epic 1 – Enables NovelBin keyword search with cover metadata.  
FR2: Epic 1 – Lets readers open books and fetch chapters without manual scraping.  
FR3: Epic 1 – Provides retry/logging surfaced to admins for ingestion failures.  
FR4: Epic 2 – Delivers adjustable typography and reader shell.  
FR5: Epic 2 – Adds bookmark CRUD experience.  
FR6: Epic 2 – Keeps progress in sync across devices for seamless resume.  
FR7: Epic 2 – Ensures responsive layouts across desktop/tablet/mobile.  
FR8: Epic 4 – Implements play/pause controls for any chapter segment.  
FR9: Epic 4 – Gives readers voice/pitch/speed control respected by TTS engine.  
FR10: Epic 4 – Surfaces TTS state feedback (processing/playing/error).  
FR11: Epic 4 – Lets admins manage available voices and TTS credentials.  
FR12: Epic 5 – Adds IPA overlay toggle on highlighted words.  
FR13: Epic 5 – Plays IPA-driven pronunciation snippets.  
FR14: Epic 5 – Injects IPA metadata directly into TTS streams.  
FR15: Epic 5 – Allows admin overrides for IPA dictionaries.  
FR16: Epic 3 – Saves books with metadata to personal libraries.  
FR17: Epic 3 – Provides library management (remove, sort, annotate).  
FR18: Epic 3 – Persists reader TTS/IPA preferences.  
FR19: Epic 3 – Enables import/export of library data.  
FR20: Epic 6 – Streams live updates for new chapters/progress changes.  
FR21: Epic 6 – Notifies when long-running TTS jobs complete.  
FR22: Epic 6 – Provides graceful fallback when real-time channels drop.  
FR23: Epic 7 – Lets admins deploy/restart via Docker and view health.  
FR24: Epic 7 – Runs smoke tests from the ops console.  
FR25: Epic 7 – Manages environment variables securely through UI/CLI.  
FR26: Epic 7 – Shows structured, filterable subsystem logs.  
FR27: Epic 7 – Exposes diagnostics (re-run TTS test, re-fetch chapter).  
FR28: Epic 7 – Sends alerts when TTS/IPA services degrade.  
FR29: Epic 8 – Authenticates users securely before granting access.  
FR30: Epic 8 – Enforces roles separating reader/admin/support capabilities.

## Epic List

### Epic 1: NovelBin Discovery & Ingestion
Deliver a seamless NovelBin discovery pipeline so readers can search, open, and fetch chapters automatically with built-in retry logging for admins.  
**FRs covered:** FR1, FR2, FR3

### Epic 2: Immersive Reading Experience
Craft the responsive reader shell with typography controls, bookmarks, and cross-device resume so readers stay immersed on any screen size.  
**FRs covered:** FR4, FR5, FR6, FR7

### Epic 3: Personal Library & Preferences
Give readers a persistent library with metadata, management tools, and stored TTS/IPA preferences plus import/export for backups.  
**FRs covered:** FR16, FR17, FR18, FR19

### Epic 4: Adaptive TTS Control Center
Empower readers and admins with real-time TTS playback, voice/pitch/speed tuning, feedback indicators, and voice catalogue management.  
**FRs covered:** FR8, FR9, FR10, FR11

### Epic 5: IPA Intelligence & Pronunciation
Overlay IPA insights, pronunciation snippets, and dictionary controls that synchronize pronunciation accuracy with live TTS streams.  
**FRs covered:** FR12, FR13, FR14, FR15

### Epic 6: Live Sync & Notifications
Keep readers in sync with real-time chapter updates, TTS job notifications, and graceful fallbacks when connectivity fluctuates.  
**FRs covered:** FR20, FR21, FR22

### Epic 7: Operations, Diagnostics & Deployment
Arm admins/support with Docker operations, smoke tests, env management, structured logs, diagnostics, and alerting to keep the stack healthy.  
**FRs covered:** FR23, FR24, FR25, FR26, FR27, FR28

### Epic 8: Security & Access Control
Secure the platform with JWT authentication and role-based access so reader/admin/support personas stay isolated and compliant.  
**FRs covered:** FR29, FR30

<!-- Repeat for each epic in epics_list (N = 1, 2, 3...) -->

## Epic 1: NovelBin Discovery & Ingestion

Deliver a seamless NovelBin discovery pipeline so readers can search, open, and fetch chapters automatically with built-in retry logging for admins.

### Story 1.0: Initialize Project from Nx Starter Template

As a developer,  
I want to scaffold the project using the prescribed Nx workspace command,  
So that all services share the standardized tooling and structure from the architecture decision.

**Acceptance Criteria:**

**Given** the project root  
**When** the developer runs `npx create-nx-workspace@22.2.6 reader-suite --preset=apps --nxCloud=false --packageManager=npm --style=tailwind --e2eTestRunner=playwright`  
**Then** an Nx workspace is created with baseline configuration committed to version control

**Given** the workspace exists  
**When** the developer generates `reader-ui` and `reader-api` via the documented Nx generators  
**Then** both apps build/serve successfully with placeholder routes and share lint/test tooling

**Given** MongoDB/Redis/TTS worker containers are required  
**When** the developer sets up Docker Compose per architecture  
**Then** services can be launched locally with `docker compose up`, environment files exist in `tools/env`, and README instructions are updated

### Story 1.1: Search NovelBin by Keyword with Metadata

As a reader,  
I want to search NovelBin titles by keyword and see covers/descriptions,  
So that I can quickly find and evaluate books without manual scraping.

**Acceptance Criteria:**

**Given** a reader enters a keyword in the search box  
**When** the system queries NovelBin via the ingestion service  
**Then** it returns a list of titles with cover image, author, rating, and brief description  
**And** the response is cached for a configurable TTL to avoid repeated scraping

**Given** NovelBin returns no results  
**When** the user searches  
**Then** the UI displays an empty state explaining no matches were found and invites the user to try another query

**Given** the NovelBin request errors or times out  
**When** the user searches  
**Then** the UI shows a friendly error, the backend logs the failure with correlationId, and the system retries according to the configured backoff

### Story 1.2: Fetch Full Book Details Without Manual Scraping

As a reader,  
I want to open a book and fetch its chapters automatically,  
So that I can start reading without copying HTML or downloading scripts.

**Acceptance Criteria:**

**Given** a reader selects a book from search results  
**When** the backend fetches the book detail page  
**Then** it stores structured metadata (title, cover, author, summary, tags, status, chapters count, last updated)  
**And** exposes it via the REST API for the UI to render

**Given** the ingestion job succeeds  
**When** the reader opens the book  
**Then** the system fetches the first page of chapters and stores chapter IDs/URLs for later retrieval

**Given** NovelBin rate-limits or fails during fetch  
**When** the backend attempts to ingest  
**Then** it retries with exponential backoff, logs the failure, and surfaces status to admins via the ops dashboard

### Story 1.3: Chapter Retrieval with Retry Logging

As a reader,  
I want chapters to load even if NovelBin hiccups,  
So that I can continue reading while admins see any failures.

**Acceptance Criteria:**

**Given** a reader opens a chapter  
**When** the backend fetches chapter content  
**Then** it stores cleaned HTML/text, navigation links, and word count for delivery to the UI

**Given** the chapter fetch fails mid-stream  
**When** the retry policy triggers  
**Then** the system retries up to the configured attempts, logs failures with correlationId, and exposes status in the ops console

**Given** all retries fail  
**When** the reader requests the chapter  
**Then** the UI shows a graceful error with an option to retry later while notifying admins via alerts

## Epic 2: Immersive Reading Experience

Craft the responsive reader shell with typography controls, bookmarks, and cross-device resume so readers stay immersed on any screen size.

### Story 2.1: Responsive Reader Shell with Typography Controls

As a reader,  
I want the reading view to be responsive with adjustable typography,  
So that I can read comfortably on any device.

**Acceptance Criteria:**

**Given** a reader opens any chapter  
**When** they toggle typography controls (font size, line height, theme)  
**Then** the UI updates instantly, persists preferences locally, and honors WCAG contrast requirements

**Given** the device width changes across breakpoints (mobile/tablet/desktop)  
**When** the reader continues scrolling  
**Then** the layout reflows per UX spec (left rail desktop, bottom nav mobile) without layout shifts

**Given** the reader uses keyboard navigation  
**When** they tab through controls  
**Then** focus indicators remain visible and aria labels describe playback, IPA, and bookmark controls

### Story 2.2: Bookmark Creation and Management

As a reader,  
I want to create and manage bookmarks while reading,  
So that I can save and revisit important points easily.

**Acceptance Criteria:**

**Given** a reader highlights a passage or taps the bookmark icon  
**When** they save the bookmark  
**Then** the backend stores chapter ID, position, optional note, and timestamp tied to the user profile

**Given** bookmarks exist  
**When** the reader opens the bookmark panel  
**Then** they can edit notes, delete entries, and jump to the saved position

**Given** the user bookmarks on one device  
**When** they open the app on another device  
**Then** the bookmark list syncs and shows the latest entries within 2 seconds or upon refresh

### Story 2.3: Resume Reading Across Devices

As a reader,  
I want the app to remember my progress and resume seamlessly,  
So that I can pick up where I left off on any device.

**Acceptance Criteria:**

**Given** a reader finishes or pauses in the middle of a chapter  
**When** they navigate away or close the app  
**Then** the system automatically records the chapter ID and scroll offset as the latest progress

**Given** the reader returns on any device  
**When** they open the app or tap “Continue Reading”  
**Then** they jump to the saved chapter and scroll position within 1 second, or see a fallback if data is unavailable

**Given** no previous progress exists  
**When** the reader opens the app  
**Then** they see prompts to start a book rather than a blank continue card

## Epic 3: Personal Library & Preferences

Give readers a persistent library with metadata, management tools, and stored TTS/IPA preferences plus import/export for backups.

### Story 3.1: Save Books to Personal Library

As a reader,  
I want to save books with metadata to my library,  
So that I can build a personal collection.

**Acceptance Criteria:**

**Given** a reader is viewing a book  
**When** they tap “Add to Library”  
**Then** the backend stores bookId, title, author, cover, description, and source metadata under the user account

**Given** the book is already saved  
**When** the user attempts to add it again  
**Then** the UI shows it is already in the library and provides options to update metadata or remove it

**Given** the user views their library  
**When** they open the library page  
**Then** books are listed with cover, progress, tags/favorites, and sort/filter controls per UX patterns

### Story 3.2: Manage Library Entries and Notes

As a reader,  
I want to manage library entries and annotations,  
So that I can keep my collection organized.

**Acceptance Criteria:**

**Given** a library entry  
**When** the reader edits notes, tags, favorite status, or categories  
**Then** updates persist to Mongo and reflect immediately in the UI

**Given** the reader wants to remove a title  
**When** they delete it  
**Then** the backend removes the entry and associated preference references (without deleting shared book metadata)

**Given** multiple books  
**When** the reader applies filters (favorites, tags) or search  
**Then** the library list updates in place without full page reloads

### Story 3.3: Persist TTS/IPA Preferences and Export Data

As a reader,  
I want my TTS/IPA preferences saved and data exportable,  
So that my setup travels with me and I can back it up.

**Acceptance Criteria:**

**Given** TTS/IPA settings (voice, pitch, speed, language, IPA toggle)  
**When** the reader adjusts them  
**Then** the backend stores preferences in their profile and auto-applies them to future sessions

**Given** the reader requests a data export  
**When** they trigger export  
**Then** the system packages their library metadata, bookmarks, and preferences into a JSON file and makes it downloadable within 60 seconds

**Given** an import file matches the schema  
**When** the reader imports  
**Then** library entries merge without duplicates, and conflicts prompt the user to choose which data to keep

## Epic 4: Adaptive TTS Control Center

Empower readers and admins with real-time TTS playback, voice/pitch/speed tuning, feedback indicators, and voice catalogue management.

### Story 4.1: Play/Pause TTS for Any Chapter Segment

As a reader,  
I want to start and pause TTS playback for any chapter segment,  
So that I can listen while reading.

**Acceptance Criteria:**

**Given** the reader selects text or taps play  
**When** they initiate TTS  
**Then** the backend queues the request, generates or streams audio, and the UI reflects the playing state within 300 ms

**Given** playback is running  
**When** the reader hits pause  
**Then** audio stops promptly, the state updates to paused, and the backend records the last timestamp

**Given** the TTS job fails  
**When** the reader starts playback  
**Then** the UI shows an error toast, logs include correlationId, and the job retries or fails gracefully per architecture rules

### Story 4.2: Voice, Pitch, and Speed Controls

As a reader,  
I want to adjust voice, pitch, and speed in real time,  
So that the narration matches my preference.

**Acceptance Criteria:**

**Given** the reader opens TTS controls  
**When** they change voice, pitch, or speed sliders  
**Then** the next playback request uses those settings, and the UI gives immediate feedback (e.g., glow or preview)

**Given** a voice is unavailable or credential missing  
**When** the reader tries to select it  
**Then** the UI disables the option and explains why, while admins see the issue in the ops console

**Given** the reader saves a preset  
**When** they load the app later  
**Then** the preset applies automatically unless overridden

### Story 4.3: TTS Status Feedback and Admin Voice Catalog

As a reader and admin,  
I want clear playback status and configurable voice catalogs,  
So that the system stays transparent and customizable.

**Acceptance Criteria:**

**Given** a playback request is pending  
**When** the backend processes it  
**Then** the UI shows “buffering/processing/playing” states with animation per UX spec

**Given** an admin opens the ops console  
**When** they view TTS settings  
**Then** they can add/remove voices, set defaults, and rotate API keys securely via Docker secrets

**Given** the admin updates credentials  
**When** they save  
**Then** the change propagates to TTS workers without requiring full stack restart, and smoke tests verify functionality

## Epic 5: IPA Intelligence & Pronunciation

Overlay IPA insights, pronunciation snippets, and dictionary controls that synchronize pronunciation accuracy with live TTS streams.

### Story 5.1: Toggle IPA Overlay on Highlighted Words

As a reader,  
I want to toggle IPA overlays on words,  
So that I understand pronunciation in-context.

**Acceptance Criteria:**

**Given** IPA data exists for a word  
**When** the reader taps or hovers per UX pattern  
**Then** an IPA bubble appears with phonetic text and accessible descriptions

**Given** the reader disables IPA mode  
**When** they toggle the control  
**Then** IPA markers disappear and the preference persists for their profile

**Given** no IPA data exists  
**When** the reader taps a word  
**Then** the UI indicates “IPA unavailable” and offers to add it later if enabled

### Story 5.2: Play IPA Pronunciation Snippets

As a reader,  
I want to hear IPA-guided pronunciation snippets,  
So that I can practice tricky words.

**Acceptance Criteria:**

**Given** an IPA entry includes a pronunciation sample  
**When** the reader taps “play pronunciation”  
**Then** a short audio snippet plays using configured voice and IPA mapping without affecting main playback

**Given** the snippet fails to generate  
**When** the reader taps play  
**Then** the system retries once and surfaces any error with remediation steps

### Story 5.3: Inject IPA Metadata into TTS and Manage Dictionaries

As an admin,  
I want IPA metadata injected into TTS streams and editable dictionaries,  
So that pronunciation stays accurate.

**Acceptance Criteria:**

**Given** IPA metadata exists for a term  
**When** the TTS worker processes the chapter  
**Then** it substitutes IPA phonemes per architecture guidelines to ensure correct pronunciation

**Given** an admin wants to override pronunciation  
**When** they edit the IPA dictionary  
**Then** changes persist to Mongo/Redis, versioned entries are logged, and future TTS jobs use the updated data

**Given** the dictionary grows large  
**When** the system loads it  
**Then** it caches entries in Redis with TTL and supports invalidation from the ops console

## Epic 6: Live Sync & Notifications

Keep readers in sync with real-time chapter updates, TTS job notifications, and graceful fallbacks when connectivity fluctuates.

### Story 6.1: Live Chapter Sync and Progress Updates

As a reader,  
I want real-time updates when new chapters or progress occur,  
So that I stay in sync without refreshing.

**Acceptance Criteria:**

**Given** a user’s progress changes or a new chapter is ingested  
**When** the backend emits WebSocket events (`library.progress.v1`, etc.)  
**Then** the UI updates within 1 second, highlighting new chapters and progress

**Given** the WebSocket disconnects  
**When** the client loses connection  
**Then** it retries with exponential backoff and falls back to polling every 30 seconds until the socket recovers

### Story 6.2: TTS Job Completion Notifications

As a reader,  
I want to know when long-running TTS jobs finish,  
So that I can return and listen.

**Acceptance Criteria:**

**Given** a TTS job exceeds a certain duration  
**When** it completes  
**Then** the backend emits a notification event and the UI shows a toast or notification badge

**Given** the user is away from the app  
**When** the job finishes  
**Then** the system queues the notification for next session and optionally sends an email/push if configured

### Story 6.3: Graceful Fallback When Real-Time Fails

As a reader,  
I want the app to revert to manual refresh if real-time fails,  
So that I can still use the app reliably.

**Acceptance Criteria:**

**Given** repeated WebSocket failures  
**When** the client exceeds retry thresholds  
**Then** it switches to polling mode automatically and informs the reader

**Given** polling is active  
**When** the socket becomes available  
**Then** the client resumes the WebSocket connection and disables extra polling

## Epic 7: Operations, Diagnostics & Deployment

Arm admins/support with Docker operations, smoke tests, env management, structured logs, diagnostics, and alerting to keep the stack healthy.

### Story 7.1: Docker Deploy & Health Dashboard

As an admin,  
I want to deploy/restart via Docker and view container health,  
So that I can manage the stack confidently.

**Acceptance Criteria:**

**Given** the admin pulls the repo  
**When** they run `docker compose up -d`  
**Then** migrations/seed scripts run automatically, services expose `/health`, and Traefik routes traffic with TLS

**Given** the admin opens the ops dashboard  
**When** containers are running  
**Then** each service card shows status (healthy/warning/error), last restart time, and quick actions per UX guidelines

### Story 7.2: Smoke Tests and Environment Management

As an admin,  
I want to run smoke tests and manage environment variables centrally,  
So that I can validate deployments.

**Acceptance Criteria:**

**Given** the admin triggers smoke tests  
**When** tests run  
**Then** NovelBin fetch, TTS playback, and IPA lookup tests execute in containers and results display in the ops console/logs

**Given** the admin updates env vars (API keys, NovelBin settings)  
**When** they save changes  
**Then** the system applies them securely (via Docker secrets/.env) and restarts only affected services

### Story 7.3: Structured Logs, Diagnostics, and Alerts

As support staff,  
I want structured logs, one-click diagnostics, and alerts when subsystems fail,  
So that I can triage issues quickly.

**Acceptance Criteria:**

**Given** the ops console  
**When** support views logs  
**Then** they can filter by subsystem (NovelBin, TTS, IPA), search by correlationId, and download logs for further analysis

**Given** a support user runs diagnostics  
**When** they trigger “Re-run TTS test” or “Re-fetch chapter”  
**Then** a one-off job executes, results display in the console, and the action is logged with timestamp/user

**Given** TTS or IPA error rates exceed thresholds  
**When** the monitoring job detects it  
**Then** alerts fire (UI, email, or webhook), and the affected status card turns warning/error with remediation tips

## Epic 8: Security & Access Control

Secure the platform with JWT authentication and role-based access so reader/admin/support personas stay isolated and compliant.

### Story 8.1: JWT Authentication for Readers

As a reader,  
I want secure login/logout with JWT,  
So that my account stays protected.

**Acceptance Criteria:**

**Given** a reader registers or logs in  
**When** credentials are validated  
**Then** the system issues short-lived access tokens (per architecture) and refresh tokens if enabled

**Given** an expired/invalid token  
**When** the reader makes an API/WebSocket request  
**Then** the server responds 401 with clear error messaging and the UI prompts re-authentication

**Given** successful logout  
**When** the reader signs out  
**Then** tokens are invalidated client-side, refresh tokens revoked (if stored server-side), and session cleared

### Story 8.2: Role-Based Access for Admin and Support Personas

As an admin/support user,  
I want role-based access so tooling is restricted appropriately,  
So that sensitive controls remain secure.

**Acceptance Criteria:**

**Given** user roles (reader, admin, support)  
**When** accessing REST routes or UI sections  
**Then** middleware enforces RBAC: readers blocked from ops APIs, support blocked from admin-only settings, etc.

**Given** WebSocket connections  
**When** clients subscribe to channels  
**Then** the server validates tokens and restricts channels by role (e.g., ops events only for admin/support)

**Given** role changes  
**When** an admin updates a user’s role  
**Then** the change takes effect immediately, logged with actor and timestamp for audit
