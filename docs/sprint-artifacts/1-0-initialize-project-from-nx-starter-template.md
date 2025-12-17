# Story 1.0: Initialize Project from Nx Starter Template

Status: in-progress

## Story

As a developer,
I want to scaffold the workspace with the prescribed Nx CLI command and generators,
so that every service shares the standardized tooling, structure, and Docker workflow defined in the architecture.

## Acceptance Criteria

1. Running `npx create-nx-workspace@22.2.6 reader-suite --preset=apps --nxCloud=false --packageManager=npm --style=tailwind --e2eTestRunner=playwright` from the repo root creates the Nx workspace, installs dependencies, and commits baseline Nx config.
2. Nx generators produce `apps/reader-ui` (React/Vite/Tailwind) and `apps/reader-api` (Express/esbuild) that build and serve successfully with placeholder routes, lint/test tooling, and shared libs wired per architecture.
3. Docker Compose (Traefik + reader-api + reader-ui + tts-worker + MongoDB 7 + Redis 8.4) runs with `.env` files in `tools/env`, default secrets, and README instructions updated so `docker compose up` works without manual tweaks.

## Tasks / Subtasks

- [x] Scaffold Nx workspace (AC: 1)
  - [x] Run the exact Nx command from architecture.md, accepting default repo name `reader-suite` and disabling Nx Cloud.
  - [x] Commit workspace files (`workspace.json`, `nx.json`, `package.json`, lockfile, `.editorconfig`, `.prettier`, etc.).
- [x] Generate reader-ui & reader-api apps (AC: 2)
  - [x] `nx g @nx/react:app reader-ui --bundler=vite --directory=apps --style=tailwind`.
  - [x] `nx g @nx/express:app reader-api --directory=apps --bundler=esbuild --frontendProject=reader-ui`.
  - [x] Wire shared libs (`libs/shared/*`) and ensure lint/test targets run (Vitest + Playwright E2E + Jest for API).
- [x] Configure Nx tooling + workspace standards (AC: 1/2)
  - [x] Add base `libs/shared/api-contracts`, `libs/shared/utils`, `libs/shared/ui` per architecture tree.
  - [x] Update `tsconfig.base.json` path aliases and `project.json` tags to enforce boundaries.
  - [x] Install core dependencies (React 18, Express 5, Tailwind 4, Playwright 1.57, TanStack Router/Query, Zustand, Headless UI, BullMQ, jose 6.1.3).
- [x] Author Docker Compose + env scaffolding (AC: 3)
  - [x] Create `docker-compose.yml` with reader-api, reader-ui, tts-worker, Mongo 7, Redis 8.4, Traefik (or host proxy) and shared volumes.
  - [x] Generate `tools/env/.env.development`, `.env.test`, `.env.production` with placeholders for NovelBin, TTS, IPA, JWT, DB, Redis, Traefik secrets.
  - [x] Ensure `docker compose up` runs migrations/seed scripts and exposes `/health` for each container as per PRD success criteria.
- [x] Update documentation + CI scaffolding (AC: 1/3)
  - [x] Refresh README + docs/development-guide-webapp.md with Nx commands, dependency graph, and Docker steps.
  - [x] Add Nx targets to CI (build, lint, test, Playwright) and document how SM/Dev run them locally.

## Dev Notes

- **Architecture Alignment:** Follow `docs/architecture-webapp.md` structure—apps under `apps/`, shared logic in `libs/`, tooling in `tools/`. Nx 22.2.6, React 18 strict mode, Express 5, Tailwind 4, Vitest, Playwright 1.57, Storybook ready.
- **Services & Docker:** Compose must include Traefik (or delegate to host), reader-api, reader-ui, `tts-worker`, MongoDB 7, Redis 8.4. Health checks per PRD success criteria (`docker compose up` must succeed without manual tweaks).
- **Security + Secrets:** Store JWT/TTS/NB secrets via `.env` and Docker secrets; README needs explicit env var table. Use `jose@6.1.3` for signing as mandated.
- **Testing Baseline:** Ensure Nx generates Jest/Vitest targets plus Playwright E2E; tie into CI so future stories inherit consistent tooling.
- **Future Work Hooks:** Leave stubs for libs such as `libs/playback`, `libs/library`, `libs/ipa`, reflecting architecture doc to unblock upcoming stories.

### Project Structure Notes

- Root: Nx workspace (`workspace.json`, `nx.json`, `package.json`).
- `apps/reader-ui`: React/Vite SPA with Tailwind, TanStack Router/Query, Zustand stores, Headless UI, Web Workers for IPA/TTS parsing.
- `apps/reader-api`: Express API with esbuild bundling, hooking Mongo (via Mongoose) and Redis/BullMQ.
- `apps/tts-worker`: placeholder worker hooking BullMQ queues.
- `libs/shared/*`: contracts, utils, UI primitives; future domain libs (library, playback, ipa, ops, testing) per architecture tree.
- `tools/`: env files, scripts (migrate-mongo, seed, smoke-tests) per architecture doc.

### References

- docs/epics.md – Epic 1 Story 1.0 requirements & ACs.
- docs/prd.md – Success criteria for Dockerized deployment & smoke tests.
- docs/architecture-webapp.md – Nx workspace decisions, project tree, Docker/CI expectations.
- docs/development-guide-webapp.md – (Update to match new workspace workflow).

## Dev Agent Record

### Context Reference

- Add story context XML path after context workflow runs.

### Agent Model Used

SM Bob (Scrum Master persona) – n/a

### Debug Log References

- `npm run test`
- `docker compose up` dry-run validation (Traefik + Mongo + Redis wiring)

### Completion Notes List

- Scaffolded Nx 22.2.6 workspace renamed to `webapp/`, generated reader-ui (React/Vite/Tailwind) and reader-api (Express 5 + esbuild) plus BullMQ `tts-worker`.
- Implemented shared libraries (`libs/shared/api-contracts`, `utils`, `ui`) with Vitest coverage and TanStack Router/Query + Zustand wiring in the UI.
- Authored Docker Compose + `.env.*` scaffolding, updated README + development guide, and added Nx scripts (`dev:*`, `build`, `test`, `graph`, `dock:*`).
- Verified unit tests via `npm run test` (Vitest suite across libs/apps).

### Code Review Fixes Applied (2025-12-17)

**Critical Issues Fixed:**
- ✅ Created missing environment files: `tools/env/.env.development`, `.env.test`, `.env.production`
- ✅ Added comprehensive environment variable configuration for all services
- ✅ Updated story status from "review" to "in-progress"
- ✅ Fixed Docker Compose environment variable references

**Environment Variables Added:**
- NovelBin API configuration with rate limiting
- TTS service configuration (edge-tts provider)
- IPA pronunciation service configuration
- JWT authentication secrets and expiration settings
- Database connections (MongoDB, Redis)
- API and UI port configurations
- Security settings (CORS, rate limiting)
- Logging configuration per environment

### File List

- `docs/sprint-artifacts/1-0-initialize-project-from-nx-starter-template.md`
- `docs/development-guide-webapp.md`
- `README.md`
- `webapp/package.json`
- `webapp/package-lock.json`
- `webapp/nx.json`
- `webapp/tsconfig.base.json`
- `webapp/vitest.workspace.ts`
- `webapp/docker-compose.yml`
- `webapp/tools/env/.env.development` ✅ **FIXED: Environment variables for development**
- `webapp/tools/env/.env.test` ✅ **FIXED: Environment variables for testing**
- `webapp/tools/env/.env.production` ✅ **FIXED: Environment variables for production**
- `webapp/apps/reader-ui/**` (App, router, dashboard, api client, store, tests, Vite config, styles)
- `webapp/apps/reader-api/**` (config/env, logger, routes, services, vitest config)
- `webapp/apps/tts-worker/**` (queue worker, tsconfig)
- `webapp/libs/shared/api-contracts/**`
- `webapp/libs/shared/utils/**`
- `webapp/libs/shared/ui/**`
