---
stepsCompleted:
- 1
- 2
- 3
- 4
- 5
- 6
- 7
- 8
- 9
- 10
inputDocuments:
- docs/index.md
- docs/project-overview.md
- docs/architecture-webapp.md
- docs/source-tree-analysis.md
- docs/development-guide-webapp.md
- docs/api-contracts-webapp.md
- research.md
- tech-spec.md
- prd.md
- master-project-guide.md
- README.md
- shard-backlog.md
documentCounts:
  briefs: 0
  research: 1
  brainstorming: 0
  projectDocs: 12
workflowType: prd
lastStep: 10
project_name: Ereader_Tts_Webapp
user_name: Darvondoom
date: '2025-12-15'
---
## Executive Summary

You already built a solid Node/Express backend with NovelBin scraping, JWT auth, and documented routes. This PRD is about closing the remaining feature gaps (Book model + personal library, TTS, IPA) and certifying that the backend runs cleanly inside your Docker deployment so the home-server install becomes the canonical runtime. The deliverable is a hardened service package: completed differentiator features plus codified container requirements (env vars, health checks, logging, volumes) so “docker compose up” after implementation just works.

### What Makes This Special

Rather than a generic backend rewrite, this effort focuses on stitching the high-value features into the existing architecture while making Docker the operational source of truth. When we’re done, anyone can pull the repo, set env vars, and boot the full TTS + library stack in containers without manual setup, which is critical for your self-hosted deployment.

## Project Classification

**Technical Type:** `web_app` backend with REST API  
**Domain:** General reading/accessibility  
**Complexity:** Low (single service, targeted enhancements)  
**Project Context:** Brownfield – extending the existing documented system

This classification reflects the documented Node/Express/Mongo architecture. The new work stays within that pattern, adding the missing feature endpoints and the Docker-hardening layer so operations align with the infrastructure you already have.


# Product Requirements Document - Ereader_Tts_Webapp

**Author:** Darvondoom
**Date:** 2025-12-15

## Success Criteria

### User Success

- Users can browse and read any NovelBin title inside the web UI without manual scraping steps.
- TTS controls (voice, pitch, speed) respond instantly and play clean audio that matches their selection.
- IPA assistance can articulate and display phonetics for multilingual terms so readers trust pronunciations.
- A self-hosting admin can bring the stack up via Docker and immediately fetch a book, trigger TTS, and hear correct output without touching code.

### Business Success

- Within the first month of release, at least 10 self-host installs are running on Docker with zero manual server tweaks.
- Support requests for “how do I deploy this?” drop to near-zero because the Docker workflow is documented and reliable.
- Completion of TTS + IPA features unlocks the differentiator story in the launch PRD, enabling you to pitch “accessible e-reader” credibly.

### Technical Success

- `docker compose up` builds the backend container, runs migrations/seed, exposes health checks, and boots without manual fixes.
- NovelBin fetches succeed for 95% of tested titles; failures degrade gracefully with retries and logs.
- TTS rendering latency stays under ~3 seconds for a typical chapter snippet even when users change voice/pitch/speed.
- IPA service can process multilingual terms with >90% accuracy against your test corpus.
- Observability: logs/metrics are wired so container logs surface TTS/IPA errors for troubleshooting.

### Measurable Outcomes

- 100% of MVP user flows (search, read, TTS playback, IPA display) complete end-to-end inside Docker in staging before release.
- At least 80% of pilot users report that the adjustable TTS settings give them “usable audio” without additional tooling.
- Library endpoints, Book model, and IPA/TTS routes hit >90% automated test coverage to keep regressions low.
- Mean time to spin up a fresh environment is under 10 minutes using the documented Docker instructions.

## Product Scope

### MVP - Minimum Viable Product

- Complete Book model + personal library endpoints so fetching/saving works.
- Implement TTS routes/services with voice/pitch/speed controls and Docker-ready dependencies.
- Implement IPA routes/services with multilingual support hooks.
- Harden Docker configuration (env vars, health checks, logging, volume mounts) and write operator docs.
- Smoke tests that run inside containers for NovelBin fetch, TTS playback, and IPA response.

### Growth Features (Post-MVP)

- UI niceties: presets for voices, playlists/queueing, bookmarking improvements.
- Enhanced IPA (stress markers, syllable audio clips, user-submitted corrections).
- Offline caching of chapters, user analytics, or optional cloud sync for reading progress.
- Auto-updater or one-click Docker image publishing.

### Vision (Future)

- Multi-device ecosystem (mobile clients) sharing the same backend.
- Advanced TTS voices (custom voices, emotional tone) and AI-guided pronunciation coaching.
- Extensible plugin system for other content sources beyond NovelBin.
- Enterprise-ready deployment (k8s charts, auto-scaling, monitoring suites).


## User Journeys

**Journey 1: Nia – "One More Chapter Before Bed"**  
Nia is a night-owl reader who just discovered a new fantasy series on NovelBin. At 11:30 PM she logs into the web app, hits search, and instantly sees accurate results pulled straight from NovelBin—no downloading scripts or copying HTML. She opens Chapter 1, hits play, and starts tweaking the TTS slider: first she swaps to a British voice, then bumps pitch +1 and speed 1.1×. The playback switches instantly, so she can keep reading while listening. When she stumbles on an Elvish name she clicks the IPA button; the phonetic spelling appears and plays a crisp pronunciation, so she feels confident discussing the book with friends the next day. She bookmarks the chapter, closes her laptop, and knows she can resume on any machine because the backend stored everything. This journey demands instant search, responsive TTS controls, and inline IPA lookups.

**Journey 2: Marcus – "Dockerized Deployment After a Host Reboot"**  
Marcus runs the webapp on his home server. After an OS update, he needs to bring the service back up fast. He pulls the latest repo, runs `docker compose up -d`, and watches the logs: migrations apply, health checks go green, and the backend announces it fetched a NovelBin sample to verify connectivity. A book fetch fails because NovelBin rate-limited him, but the container logs show the retry backoff working. Marcus tail-follows the IPA and TTS services, sees no errors, and hits the web UI to fetch a book and play audio—all within ten minutes of the reboot. That gives him confidence the deployment recipe is stable. This journey exposes requirements for Docker env configuration, health endpoints, observability logs, and automated sanity checks.

**Journey 3: Sara – "Learning Multilingual Pronunciations on the Fly"**  
Sara studies linguistics and reads a bilingual novel in the app. As she scrolls, the backend detects tagged terms and pipes IPA hints straight into the TTS engine, so when she hits play the narrator naturally switches phonemes instead of mangling names. If she taps a difficult word, the UI reveals the phonetic spelling plus an audio snippet generated from the IPA, letting her compare her own pronunciation. She slows the TTS to 0.8× and immediately hears the same IPA-driven articulation, which she records for class notes. That seamless loop—IPA metadata feeding the live TTS stream—makes the tool irreplaceable for her studies.

**Journey 4: Lena – "Support Case: TTS Not Speaking"**  
Lena handles support requests. A user reports TTS silence. Lena checks the admin dashboard: the container log shows an env misconfiguration—no API key. She updates the secret, restarts only the TTS service, and reruns a built-in TTS smoke test that plays audio in the admin console. She replies to the user with confidence because the system gave her precise diagnostics. This journey shows the need for admin tooling, health/smoke checks, and actionable logs.

### Journey Requirements Summary

- Instant NovelBin search + bookmarking for readers (Journey 1)  
- Real-time TTS/IPA controls in the reading UI (Journeys 1 & 3)  
- IPA services with multilingual support and audio cues (Journey 3)  
- Dockerized deployment workflow with health checks/logs/retries (Journey 2)  
- Admin/support instrumentation: logs, smoke tests, env secret management (Journey 4)


## Web App Specific Requirements

### Project-Type Overview
Full SPA: the React frontend stays bundled as a single-page app that talks to the Node API. No server rendering or multi-page flows. Self-hosting means we control the hosting stack and don’t need SEO-friendly public pages.

### Technical Architecture Considerations
- Client/Server: React SPA served via Docker/Nginx → API calls to Node backend (auth, books, TTS, IPA).
- Real-time: add WebSocket or SSE channel for live chapter sync/streaming events so the reader updates as new content loads or TTS status changes.
- Deployment: Dockerized frontend container alongside backend, sharing environment settings (API URL, TTS config).
- Observability: browser logging hooks that surface TTS/IPA errors, plus real-time status indicators in the UI.

### Browser Support Matrix
| Browser / Device | Support Level | Notes |
| --- | --- | --- |
| Chrome (latest desktop) | Primary | Optimize/debug here first |
| Firefox (latest desktop) | Full | Ensure text rendering/TTS controls consistent |
| Safari (latest desktop) | Full | Verify audio playback policies / IPA audio |
| Chrome/Firefox/Safari on iOS/Android | Secondary | SPA should remain responsive; no store distribution needed |

### Responsive Design Plan
- Breakpoints: mobile (<640px), tablet (641–1024px), desktop (>1025px).
- Reader layout: adaptive typography, adjustable line spacing controls surfaced both on desktop and mobile.
- TTS/IPA controls: floating panel on desktop; collapsible drawer on mobile so voice/pitch/sliders remain accessible.
- Admin/support screens can stay desktop-first but avoid outright breakage on tablets.

### Performance Targets
- Initial SPA bundle load < 3 s on broadband; use code-splitting for admin tools.
- NovelBin fetch + render < 2 s for typical chapter (assuming scraping completes on backend).
- Real-time sync events propagate to UI within 1 s (WebSocket/SSE).
- TTS controls respond < 300 ms to user adjustments (UI feedback even if backend processing takes longer).

### SEO Strategy
- Self-hosted/private: no need for public indexable pages.
- Provide optional metadata (title/description) for link sharing, but skip heavy SEO features.
- Focus effort on internal discoverability (search inside library) instead.

### Accessibility Level
- Target WCAG 2.1 AA for reader surfaces.
  - Keyboard navigation for all controls (TTS sliders, IPA toggles).
  - High-contrast themes + font scaling.
  - Screen-reader friendly structure (ARIA labels for playback, IPA pronunciations as accessible descriptions).
  - Provide transcripts or text equivalents for audio cues where feasible.

### Implementation Considerations
- Need real-time transport (likely WebSocket) plus fallback polling if connection drops.
- SPA deploy pipeline: build → dockerize → serve via reverse proxy with gzip/brotli to hit performance numbers.
- Browser feature detection for Web Audio API (TTS preview) and graceful fallback on older browsers.


## Functional Requirements

### Book Discovery & Ingestion
- FR1: Readers can search NovelBin titles by keyword and see results with cover/metadata.
- FR2: Readers can open a book and fetch chapters from NovelBin without manual scraping.
- FR3: The system retries and logs NovelBin fetch failures, surfacing status to admins.

### Reading Experience & Bookmarks
- FR4: Readers can open a chapter in the web reader with adjustable typography and line spacing.
- FR5: Readers can create, edit, and remove bookmarks or reading progress markers.
- FR6: Readers can resume reading from the last saved position across devices.
- FR7: The UI adapts responsively (mobile/tablet/desktop) without breaking core controls.

### Text-to-Speech Controls
- FR8: Readers can start/pause TTS playback for any chapter segment.
- FR9: Readers can adjust voice, pitch, and speed; the TTS engine respects those selections.
- FR10: Readers receive UI feedback if TTS is processing, playing, or encounters an error.
- FR11: Admins can configure available TTS voices and underlying service credentials.

### IPA & Pronunciation Assistance
- FR12: Readers can toggle IPA overlays for highlighted words to view phonetic spelling.
- FR13: Readers can play an IPA-driven pronunciation snippet for selected terms.
- FR14: The system injects IPA metadata into TTS streams so pronunciation matches multilingual content.
- FR15: Admins can manage IPA dictionaries or add custom overrides for specific words.

### Personal Library & Profiles
- FR16: Readers can save books to a personal library with metadata (title, author, cover).
- FR17: Readers can view and manage saved books (remove, sort, annotate).
- FR18: Readers can set TTS/IPA preferences (default voice, pitch, speed, languages) that persist.
- FR19: Readers can export or import their library data for backup.

### Real-Time Sync & Notifications
- FR20: Readers see live updates when new chapters are fetched or another device changes progress.
- FR21: Readers receive notifications if long-running TTS jobs complete while they browse elsewhere.
- FR22: The system gracefully falls back (polling/manual refresh) if real-time connection drops.

### Deployment & Admin Operations
- FR23: Admins can deploy or restart the app with Docker commands and view container health status.
- FR24: Admins can run automated smoke tests (book fetch, TTS, IPA) from an ops console.
- FR25: Admins can configure environment variables (API keys, NovelBin settings) through a secure interface.

### Support & Diagnostics
- FR26: Support users can view structured logs and filter by subsystem (NovelBin, TTS, IPA).
- FR27: Support users can trigger diagnostic actions (e.g., re-run TTS test, re-fetch a chapter) from the console.
- FR28: Support users receive alerts when critical services (TTS/IPA) fail or exceed error thresholds.

### Security & Access
- FR29: Users authenticate with secure credentials before accessing the reader or admin tools.
- FR30: Roles separate reader, admin, and support capabilities to prevent unauthorized actions.


## Non-Functional Requirements

### Performance
- Search, chapter load, and bookmark operations should complete within 2 seconds for typical NovelBin titles; the reader shows progress indicators if longer.
- TTS control changes (voice/pitch/speed) must reflect in playback within 300 ms to keep the UI feeling immediate.
- Real-time sync events (new chapter, progress update) should propagate to active clients within 1 second, with fallback polling every 30 seconds if sockets drop.

### Security
- All API traffic uses HTTPS; credentials, NovelBin keys, and TTS secrets are stored encrypted at rest.
- JWT-based auth tokens expire within 24 hours; refresh requires re-authentication.
- Role-based access ensures admin/support tools are inaccessible to standard readers.

### Scalability & Concurrency
- The Docker stack must support at least 50 concurrent readers and 10 simultaneous TTS jobs without performance degradation >10%.
- System can scale horizontally by adding containers; configuration is externalized via env vars so additional nodes are plug-and-play.

### Accessibility
- Reader UI conforms to WCAG 2.1 AA (keyboard navigation, ARIA labels, color contrast, scalable fonts).
- All IPA/TTS outputs have text equivalents; TTS controls are operable via keyboard and screen readers.

### Reliability & Monitoring
- Each container exposes a health endpoint consumed by Docker Compose / monitoring to auto-restart unhealthy services.
- Structured logs include correlation IDs for NovelBin, TTS, IPA subsystems so support can trace issues quickly.
- Critical failures (e.g., TTS engine down) trigger alerts to admins/support within 5 minutes.

