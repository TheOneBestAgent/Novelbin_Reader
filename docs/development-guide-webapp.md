# Development Guide – Reader Suite WebApp

**Updated:** 2025-12-16  
**Stack:** Nx 22.2.6 · React 18 · Express 5 · BullMQ · MongoDB 7 · Redis 8.4  

## 1. Workspace Overview

| Layer | Location | Notes |
| --- | --- | --- |
| Reader UI | `webapp/apps/reader-ui` | React + Vite + Tailwind, TanStack Router/Query, Zustand store |
| Reader API | `webapp/apps/reader-api` | Express 5, BullMQ queueing, shared contracts, REST endpoints |
| TTS Worker | `webapp/apps/tts-worker` | BullMQ worker that simulates IPA/TTS processing |
| Shared Contracts | `webapp/libs/shared/api-contracts` | Canonical TypeScript contracts + response helpers |
| Shared Utils | `webapp/libs/shared/utils` | Env loader + Winston logger factory + helper utilities |
| Shared UI | `webapp/libs/shared/ui` | Tailwind components used by the dashboard |

Nx path aliases (`tsconfig.base.json`) expose each lib via `@reader-suite/*`.

## 2. Prerequisites

- Node.js **22+**
- npm (repo ships with `package-lock.json`)
- Docker Desktop (for Compose stack)
- MongoDB + Redis are provided via Compose; no local install required.

Install workspace dependencies once:

```bash
cd webapp
npm install
```

## 3. Environment Configuration

Scaffolded `.env` files live in `webapp/tools/env`.

```bash
cp webapp/tools/env/.env.development webapp/.env
```

Key variables:

| Variable | Purpose |
| --- | --- |
| `API_PORT`, `UI_PORT`, `APP_PORT` | Bind ports for API, UI, and Traefik |
| `NOVELBIN_BASE_URL` | Source used by NovelbinService (defaults to `https://novelbin.com`) |
| `REDIS_URL`, `MONGO_URI` | Queue + persistence configuration |
| `JWT_SECRET`, `EDGE_TTS_VOICE` | Future auth + TTS knobs |
| `TTS_QUEUE_NAME`, `WORKER_CONCURRENCY` | BullMQ settings shared by API + worker |

`@reader-suite/utils`’ `loadEnvConfig()` parses these values for every service.

## 4. Local Development Commands

From `webapp/`:

| Command | Description |
| --- | --- |
| `npm run dev:ui` | Launches Vite dev server on `http://localhost:4173` |
| `npm run dev:api` | Builds + serves Express API on `http://localhost:4000` |
| `npm run dev:worker` | Starts BullMQ worker pod listening to Redis |
| `npm run test` | Runs all Vitest suites (UI + shared libs + API services) |
| `npm run build` | Nx build for UI, API, worker, and libs |
| `npm run graph` | Opens Nx project graph |

Individual Nx targets remain available: `npx nx run reader-ui:dev`, `npx nx run reader-api:serve`, etc.

## 5. Docker Compose Workflow

`webapp/docker-compose.yml` wires:

- Traefik reverse proxy on port `8080`
- Reader UI + API containers that execute the Nx dev scripts
- TTS worker container
- MongoDB 7 + Redis 8.4

```bash
cd webapp
docker compose up --build
```

> Run `npm install` locally before using Compose (containers mount the repo).

## 6. Project Structure Highlights

```
webapp/
├── apps/
│   ├── reader-ui/             # React dashboard
│   ├── reader-api/            # Express 5 API (routes, services, config)
│   └── tts-worker/            # BullMQ worker
├── libs/shared/
│   ├── api-contracts/         # TypeScript contracts + sample data helpers
│   ├── utils/                 # Env loader, Winston logger, health helpers
│   └── ui/                    # Tailwind components (PageShell, BookGrid, etc.)
├── tools/env/.env.*           # Environment templates
└── docker-compose.yml
```

## 7. Development Recipes

### Fetching NovelBin Metadata

`NovelbinService` (`apps/reader-api/src/services/novelbin.service.ts`) now performs real HTTP scraping with Cheerio selectors, caches search payloads in Redis, and exposes helpers `fetchBookDetail` / `fetchChapters` that feed the ingestion pipeline. Book metadata + the first page of chapters are persisted via `BookIngestionModel` and refreshed through BullMQ (`BookIngestionService`). Re-scrapes respect SWR TTLs defined by `NOVELBIN_CACHE_TTL_MS` / `NOVELBIN_CACHE_SWR_MS`. Update `.env.*` with the correct `REDIS_URL` / NovelBin tuning when running locally.

### Chapter Content Ingestion

Story 1.3 introduces the chapter ingestion queue:

- Model: `apps/reader-api/src/models/chapter-content.model.ts`
- Queue/service: `apps/reader-api/src/services/chapter-ingestion.service.ts`
- Routes: `GET /api/books/:slug/chapters/:chapterId`
- Sanitization: server-side via `sanitize-html` (configure tags in the service)
- Environment knobs: `CHAPTER_CACHE_TTL_MS` (default 30m) and `CHAPTER_FETCH_CONCURRENCY` (default 1) set in `.env.*`

Chapter fetches reuse the same Redis + BullMQ infrastructure as book ingestion. Cache hits respond immediately while stale entries trigger background refreshes.

### Enqueueing TTS Jobs

- API route: `POST /api/tts/jobs`
- Payload validated via `buildTtsJobPayload`
- Jobs are pushed to `TTS_QUEUE_NAME`
- Worker (BullMQ) processes jobs and logs status via Winston

### React Dashboard

- Data fetching via TanStack Query inside `apps/reader-ui/src/app/dashboard.tsx`
- Router powered by `@tanstack/react-router`
- Shared UI kit (PageShell, StatCard, BookGrid) imported from `@reader-suite/ui`

## 8. Testing

Vitest is configured globally (`vitest.workspace.ts`) to pick up every `vitest.config.*` file.

```bash
npm run test             # All suites
npx vitest run libs      # Shared libs only
npx vitest run apps/reader-ui
```

API service tests live in `apps/reader-api/src/services/*.spec.ts` and use the same Vitest runner.

## 9. Logging & Monitoring

`@reader-suite/utils` exposes `createLogger(scope)` which wraps Winston with timestamped console output. Each service instantiates a scoped logger (`reader-api`, `tts-worker`) to ensure consistent formatting.

Health telemetry surfaces via `GET /api/health`, which reports initialized services and environment metadata.

## 10. Next Steps

- Harden authentication once JWT/IAM specs are finalized.
- Expand BullMQ worker to integrate actual Edge TTS + IPA overlay once available.

This guide will stay in sync with sprint artifacts so future stories inherit a single source of truth for environment, commands, and architecture conventions.
