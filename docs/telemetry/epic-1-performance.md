# Epic 1 Performance Telemetry

**Last Updated:** 2025-12-17  
**Owner:** Scrum Master (Bob)  
**Scope:** FR1–FR3 (search, metadata ingestion, chapter retrieval)

This checklist captures how we validate the PRD latency goals for Epic&nbsp;1. It also records the most recent measurement results (or blockers) so we can demonstrate compliance before moving on to Epic&nbsp;2.

## 1. Targets

| Flow | Endpoint(s) | PRD Target | Notes |
| --- | --- | --- | --- |
| **Search** | `GET /api/books/search?query=<term>` | Response < **2 s** (cache hit ≤ 500 ms) | Requires seeded NovelBin data + Redis |
| **Book Metadata** | `GET /api/books/:slug` + `/chapters` | Response < **2 s** on cache hit, start SWR refresh < 250 ms | Uses Mongo + BullMQ |
| **Chapter Retrieval** | `GET /api/books/:slug/chapters/:chapterId` | Response < **3 s** cold, cache hit ≤ 500 ms | HTML sanitized + TTL refresh |

## 2. How to Measure

1. **Start dependencies**
   ```bash
   cd webapp
   docker compose up -d mongo redis
   npm run dev:api
   ```
   > If Docker is unavailable, the API cannot connect to Mongo/Redis (see “Current Status” below).

2. **Obtain an access token** (temporary helper)
   ```bash
   curl -X POST http://localhost:4000/api/auth/register \
     -H 'content-type: application/json' \
     -d '{"username":"telemetry","password":"password123"}'
   ```

3. **Run the telemetry script** (uses `autocannon` for consistent sampling):
   ```bash
   npx autocannon -c 5 -d 15 \
     -H "Authorization: Bearer $TOKEN" \
     http://localhost:4000/api/books/search?query=hero

   npx autocannon -c 5 -d 15 \
     -H "Authorization: Bearer $TOKEN" \
     http://localhost:4000/api/books/hero-slug

   npx autocannon -c 3 -d 15 \
     -H "Authorization: Bearer $TOKEN" \
     http://localhost:4000/api/books/hero-slug/chapters/chapter-1
   ```

4. **Log the P95 latency** from each run in the table below.

## 3. Latest Results

| Flow | Budget | Result (P95) | Status | Notes |
| --- | --- | --- | --- | --- |
| Search | ≤ 2 s (≤ 0.5 s hit) | _Blocked_ | ⚠️ Pending | Containers are running, but `nx run reader-api:serve` fails before the HTTP server can start due to existing TypeScript build errors (see Blockers below). |
| Book metadata | ≤ 2 s | _Blocked_ | ⚠️ Pending | Same compiler failure prevents `/api/books/:slug` from running. |
| Chapter retrieval | ≤ 3 s (≤ 0.5 s hit) | _Blocked_ | ⚠️ Pending | Same compiler failure prevents `/chapters` paths from running. |

## 4. Current Status / Blockers

- `docker compose up -d mongo redis` now succeeds (Mongo + Redis containers are healthy), but the telemetry script still can’t run because the API server never starts.
- `nx run reader-api:serve` (and `npm run dev:api`) both fail immediately when webpack tries to build the API bundle: TypeScript reports ~50 errors (missing env vars, missing types, incompatible Redis arguments, etc.) so the server never reaches `listen`. The backlog listed by the compiler must be resolved before any latency measurement can happen.

## 5. Next Steps Once Docker Is Available

1. Start Docker Desktop (or equivalent daemon) so `docker compose up` can provision Mongo/Redis.
2. Re-run the measurement commands above and record the actual P95 numbers in Section&nbsp;3.
3. If any metric exceeds the budget, create a follow-up task under Epic 2 to tune caching or retry logic.

## 6. Observability Notes

- The library search UI now logs the correlation ID every time a NovelBin request fails (see the error toast); copy that value into Ops console logs so `novelbin_retries` metrics can be tied to specific traces.
- `/api/books/search` now surfaces `meta.cacheStatus`, `cachedAt`, `cacheExpiresAt`, and `revalidateAfter` in every response so telemetry (autocannon) can validate TTL expirations while measuring P95 latency.

## 7. References

- PRD (§Success Criteria / Technical Success)
- Architecture doc (§Performance Targets, Observability)
- Docs: `docs/sprint-artifacts/1-1`, `1-2`, `1-3` for caching + retry expectations

_This file replaces ad-hoc notes so the telemetry task in the retro to-do list stays visible and auditable._
