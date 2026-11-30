# AegisAI Gateway — Single-Process Consolidation Feasibility for Render Free (512 MB)

> **Status:** Feasibility Audit Only (no code or configuration modified, nothing deployed or pushed)  
> **Target:** One Render Free Docker Web Service (512 MB RAM, single `$PORT`)  
> **Date:** 2026-11-30  

---

## 1. Executive Verdict: **CONDITIONAL GO**

All **six** backend Express applications (**Identity**, **AI Gateway**, **Privacy Scanner**, **Policy & Approval**, **Model Provider**, and **Security Audit**) **can** run inside **one Node.js process** on a **single Render Free (512 MB RAM)** instance while preserving every microservice boundary, real database/Redis integration, and existing API contract — **provided** the frontend is hosted on Vercel, databases are external (Neon + MongoDB Atlas M0 + Upstash Redis), and the specific consolidation rules below are followed.


---

## 2. Inspection Findings Across All 6 Services

### 2.1 Express App Separation (`app` vs `server`)
Every service cleanly separates Express `app` construction from `app.listen()`:
- **Identity:** `Identity/src/app.ts` exports `app`; `Identity/src/server.ts` calls `app.listen(config.port)`.
- **AIGateway:** `AIGateway/src/app.js` exports `app`; `AIGateway/src/server.js` calls `initRedisClient()` then `app.listen(env.port)`.
- **PrivacyScanner:** `PrivacyScanner/src/app.js` exports `app`; `PrivacyScanner/src/server.js` calls `app.listen(env.port)`.
- **PolicyApproval:** `PolicyApproval/src/app.js` exports `app`; `PolicyApproval/src/server.js` calls `app.listen(env.port)`.
- **ModelProvider:** `ModelProvider/src/app.js` exports `app`; `ModelProvider/src/server.js` calls `app.listen(env.port)`.
- **SecurityAudit:** `SecurityAudit/src/app.js` exports `app`; `SecurityAudit/src/server.js` calls `await database.connect()` + `await auditEventRepository.initIndexes()` before `app.listen(env.port)`.

### 2.2 Startup Initialization Beyond `app.listen()`
- **`AIGateway`:** `initRedisClient()` is currently called only in `AIGateway/src/server.js`. Importing `app` without calling `initRedisClient()` causes `AIGateway` to fall back to its in-memory `Map` (`InMemoryFallbackStore`). A unified entrypoint **must** call `initRedisClient()` explicitly before serving traffic.
- **`SecurityAudit`:** `database.connect()` and `auditEventRepository.initIndexes()` are called only in `SecurityAudit/src/server.js`. Importing `app` without calling them leaves `getEventsCollection()` returning `null`. A unified entrypoint **must** `await database.connect()` and `await auditEventRepository.initIndexes()` before `server.listen()`.

### 2.3 Prisma & PostgreSQL (5 Databases)
- Each of the 5 PostgreSQL services uses a **distinct** `DATABASE_URL` environment variable in its `prisma/schema.prisma`:
  - `IDENTITY_DATABASE_URL`
  - `GATEWAY_DATABASE_URL`
  - `PRIVACY_DATABASE_URL`
  - `POLICY_DATABASE_URL`
  - `MODEL_DATABASE_URL`
- Because each service retains its own `node_modules/@prisma/client` and `node_modules/.prisma/client`, Node's CommonJS resolution resolves each service's generated `PrismaClient` from its own folder — **zero schema/client collision** in one process.
- **Important:** In Prisma 6, each `PrismaClient` spawns a native Rust `query-engine` child process (~25–45 MB each). So 1 Node process still spawns 5 small query-engine processes.

### 2.4 Inter-Service HTTP Communication
- `AIGateway/src/clients/*` (`IdentityClient`, `PrivacyScannerClient`, `PolicyClient`, `ModelProviderClient`, `SecurityAuditClient`) and peer clients use `fetch(`${this.baseUrl}/v1/...`)` with `AbortController` timeouts.
- Because Node.js HTTP is non-blocking, loopback HTTP calls (`http://127.0.0.1:${PORT}/api/<service>/v1/...`) inside the same Node process work cleanly without event-loop deadlocks and with <1 ms network overhead.
- Server-to-server `fetch` sends no `Origin` header, so CORS checks on all 6 sub-apps permit internal loopback calls automatically.

### 2.5 Middleware, Routes, Auth & Error-Handler Isolation
- Mounting each service as an Express sub-app (`rootApp.use('/api/identity', identityApp)`, etc.) preserves complete isolation:
  - Express strips the mount prefix (`/api/identity`) from `req.url` before entering the sub-app, so all existing `/v1/*` and `/health/*` routes work unchanged.
  - Each sub-app keeps its own `helmet()`, `cors()`, `express.json()` (no global body-parser on `rootApp`, avoiding double-parse errors), `requestLogger`, `contentNegotiationMiddleware`, `cacheControl`, `etagCacheMiddleware`, `404` handler, and `errorHandler`.
  - All 6 services resolve their `openapi/*.yaml` relative to `__dirname` (not `process.cwd()`), so Swagger UI continues to work.
- **No background cron jobs or `setInterval` timers** exist in any of the 6 services (`setTimeout` is used only for per-request HTTP aborts and shutdown timeouts).

### 2.6 Environment Variable Collisions
- All 6 `env.*` files call `dotenv.config()` (which does not overwrite existing `process.env` variables).
- `PORT` is read by `Identity`, `SecurityAudit` (`AUDIT_PORT`), and the others (`GATEWAY_PORT`, `PRIVACY_PORT`, `POLICY_PORT`, `MODEL_PORT`). When mounted on one `rootApp`, only the unified server binds `process.env.PORT`.
- `JWT_ACCESS_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `INTERNAL_SERVICE_KEY`, and `CORS_ORIGINS` are already aligned across all 6 services.

---

## 3. Recommended Consolidated Architecture

```text
Vercel (Free Hobby)                     Render Free Web Service (512 MB RAM, 1 Container)
┌──────────────────────┐  HTTPS /api/*  ┌────────────────────────────────────────────────┐
│ React + Vite SPA     │ ─────────────► │ Unified Node.js Process (PORT=$PORT)           │
│ (vercel.json proxy   │                │  ├─ GET /health/live, /health/ready            │
│  + SPA fallback)     │                │  ├─ /api/identity  → Identity app              │
└──────────────────────┘                │  ├─ /api/gateway   → AIGateway app + Redis     │
                                        │  ├─ /api/privacy   → PrivacyScanner app        │
                                        │  ├─ /api/policy    → PolicyApproval app        │
                                        │  ├─ /api/model     → ModelProvider app         │
                                        │  └─ /api/audit     → SecurityAudit app + Mongo │
                                        └───────┬─────────────────┬────────────────┬─────┘
                                                │                 │                │
                                                ▼                 ▼                ▼
                                          Neon Postgres     Upstash Redis    MongoDB Atlas
                                           (5 DBs, TLS)     (rediss://)       (M0, TLS)
```

---

## 4. Required Code & Configuration Changes (When Approved)

1. **Create a unified root entrypoint (e.g., `server.unified.js`):**
   - Load root/env config once.
   - Call `AIGateway`'s `initRedisClient()`.
   - `await` `SecurityAudit`'s `database.connect()` and `auditEventRepository.initIndexes()`.
   - Create `rootApp = express()` (with `app.set('trust proxy', 1)`), expose `/health/live` and `/health/ready`, and mount all 6 apps at `/api/identity`, `/api/gateway`, `/api/privacy`, `/api/policy`, `/api/model`, and `/api/audit`.
   - Start one HTTP server on `process.env.PORT || 10000` and wire unified `SIGINT`/`SIGTERM` shutdown to close HTTP, all 5 Prisma clients, Redis, and MongoDB.
2. **Create a unified root `Dockerfile.render` (preserving existing per-service Dockerfiles & `docker-compose.prod.yml`):**
   - Multi-stage `node:24-alpine` build installing dependencies for all 6 services, building `Identity` TypeScript (`npm run build`), and generating all 5 Prisma clients.
   - Set `NODE_OPTIONS="--max-old-space-size=256"`.
   - Run `prisma migrate deploy` **sequentially** (one service at a time, or as a Render build/pre-deploy command) — never concurrently at container boot.
3. **Remove `"aegis-ai-platform": "file:.."` from all 6 backend `package.json` files:**
   - Prevents `npm ci` failures inside Docker contexts where `..` is outside the service folder.
4. **Configure internal loopback URLs in Render env:**
   - `IDENTITY_SERVICE_URL=http://127.0.0.1:10000/api/identity` (and similarly for `GATEWAY`, `PRIVACY`, `POLICY`, `MODEL`, `AUDIT` using Render's `$PORT`).
5. **Reduce MongoDB pool size (`SecurityAudit/src/config/database.js`):**
   - Lower `maxPoolSize` from `20` to `5` (or configurable via env) to conserve memory and MongoDB Atlas M0 connections.
6. **Frontend (`frontend/vercel.json`):**
   - Add SPA fallback rewrite and `/api/*` proxy rewrites to the Render service URL.

---

## 5. Expected Memory Usage (Consolidated Single Process)

| Component | Idle RSS | Under Active Load |
|---|---|---|
| 1 × Node.js 24 unified process (`--max-old-space-size=256`) | ~90–130 MB | ~160–240 MB |
| 5 × Prisma Query Engine binaries (`~25–40 MB` each) | ~125–200 MB | ~150–225 MB |
| **Total Steady-State RAM** | **~215–330 MB** | **~310–465 MB** |

*(Compare to 6 separate Node processes: ~455–695 MB idle / ~700–1,200+ MB under load.)*

---

## 6. Risks & Compatibility Issues

1. **Tight 512 MB Headroom Under Concurrency:** With ~310–465 MB under load, heavy concurrent `argon2` logins or parallel `prisma migrate deploy` at boot could still trigger an OOM kill. **Mitigation:** Run `prisma migrate deploy` sequentially in the build/release phase (not at server boot) and cap V8 heap with `--max-old-space-size=256`.
2. **Render Free 15-Minute Idle Spin-Down:** First request after 15 minutes of inactivity incurs a ~30–50s container wake-up delay. **Mitigation:** Keep startup fast (no `prisma migrate deploy` on every wake) and configure frontend request timeouts (`25000ms` in `api-client.ts`) or retry/loading UX.
3. **AIGateway Startup Order:** `AIGateway` must mount and initialize Redis before receiving traffic, and `SecurityAudit` must finish `database.connect()` before `rootApp.listen()` (or `/health/ready` returns `503`).
4. **Shared Process Fault Isolation:** An uncaught exception in one sub-app affects all 6 services. **Mitigation:** All 6 apps already have Express error handlers and `uncaughtException`/`unhandledRejection` safety; ensure unified `server.js` logs errors without crashing on non-fatal promise rejections.
5. **External DB Connection Limits:** Free Neon Postgres and MongoDB Atlas M0 have connection caps; use Neon's pooled URL (`-pooler`) if needed and keep `maxPoolSize` low (`5`).

---

## 7. Final Recommendation

**GO (Conditional)** for **Vercel (Frontend) + Single-Process Consolidated Backend on Render Free (512 MB)**, using external **Neon PostgreSQL**, **MongoDB Atlas M0**, and **Upstash Redis**.

Existing per-service Dockerfiles and `docker-compose.prod.yml` remain **100% intact** for full multi-container Docker / VM deployments.

*Awaiting your approval before implementing any changes.*
