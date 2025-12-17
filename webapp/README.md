# Reader Suite Nx Workspace

This workspace bootstraps the entire Reader Suite stack (web app, backend API, and asynchronous worker) using Nx 22.2.6.

## Projects

| Project | Description |
| --- | --- |
| `apps/reader-ui` | React + Vite front-end with Tailwind, TanStack Router/Query, Zustand state, shared UI kit |
| `apps/reader-api` | Express 5 API with BullMQ-backed TTS job enqueueing and NovelBin search gateway |
| `apps/tts-worker` | BullMQ worker that simulates IPA/TTS processing and publishes job events |
| `libs/shared/api-contracts` | Shared TypeScript contracts + helper factories for API payloads |
| `libs/shared/utils` | Env configuration loader, Winston logger factory, helper utilities |
| `libs/shared/ui` | Reusable, Tailwind-powered UI primitives used by the dashboard |

## Prerequisites

- Node.js 22+
- PNPM/NPM (the repo uses npm lockfiles)
- Docker (for the local Compose stack)

Install dependencies once:

```bash
cd webapp
npm install
```

## Scripts & Tasks

| Command | Description |
| --- | --- |
| `npm run dev:ui` | Starts the Reader UI on http://localhost:4173 |
| `npm run dev:api` | Boots the Express API on http://localhost:4000 |
| `npm run dev:worker` | Runs the BullMQ worker against the configured Redis |
| `npm run test` | Executes all Vitest suites (UI + shared libs + API services) |
| `npm run build` | Builds every project with Nx |
| `npm run graph` | Visualizes dependency graph (Nx) |

All Nx targets can still be executed with `npx nx <target> <project>`.

## Environment Files

Environment defaults live in `tools/env`. Copy the desired template before running services:

```bash
cp tools/env/.env.development .env
```

Important variables:

- `API_PORT`, `APP_PORT`, `UI_PORT`
- `NOVELBIN_BASE_URL`
- `REDIS_URL`, `MONGO_URI`
- `TTS_QUEUE_NAME`, `WORKER_CONCURRENCY`
- `JWT_SECRET`, `EDGE_TTS_VOICE`

The Express app and worker both rely on these values via `@reader-suite/utils`.

## Docker Compose

`docker-compose.yml` wires:

- Traefik front proxy
- Reader API / UI containers that run Nx dev servers
- BullMQ worker
- MongoDB 7 + Redis 8.4

```bash
docker compose up --build
```

> Make sure `npm install` has been executed locally before using Compose (the services mount the repo into containers).

## Project Layout Highlights

- Shared libs are namespaced under `libs/shared/*` with strict path aliases in `tsconfig.base.json`.
- Tailwind 4 alpha is configured once per project via `tailwind.config.js`.
- `tools/env` keeps `.env.*` scaffolding checked in for sprint visibility.
- Docker Compose references the Nx scripts so `docker compose up` mirrors local dev workflows.

## Useful Nx Targets

```bash
npx nx dev reader-ui        # UI dev server
npx nx serve reader-api     # Express API (build + run)
npx nx serve tts-worker     # BullMQ worker
npx nx test reader-ui       # Run Vitest for UI
npx nx test shared-api-contracts
```

Happy shipping!
