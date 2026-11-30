# AegisAI Gateway — Vercel Deployment Compatibility Audit

> **Status:** Audit Only (no application code or configuration modified)  
> **Repository:** https://github.com/neha-nupur/AegisAi_Gateway  
> **Date:** 2026-11-30  

---

## Executive Summary

AegisAI Gateway consists of **7 deployable applications** (1 React + Vite SPA and 6 Express 5 microservices) backed by **5 PostgreSQL schemas/databases**, **1 MongoDB database**, and **1 Redis instance**.

While all 6 Express services cleanly separate Express `app` creation (`src/app.*`) from `app.listen()` (`src/server.*`), **deploying the 6 backend microservices onto Vercel Serverless Functions (Architecture A) is NOT recommended** as-is due to:
1. **Cascading synchronous inter-service hops** (`AIGateway` → `Identity` → `PrivacyScanner` → `PolicyApproval` → `ModelProvider` → `SecurityAudit`) that compound cold starts and threaten Vercel Hobby's **10-second** execution limit (and `ModelProvider`'s `30000ms` LLM timeout).
2. **Stateful / startup-coupled infrastructure**: `AIGateway` initializes `ioredis` in `server.js` (with a per-process `InMemoryFallbackStore` `Map` that breaks rate limiting/idempotency across serverless invocations), and `SecurityAudit` connects to MongoDB and builds indexes in `startServer()` before listening.
3. **Monorepo `file:..` dependency**: Every backend `package.json` includes `"aegis-ai-platform": "file:.."`, which breaks isolated service installs if deployed as separate Vercel projects.
4. **Native & connection-heavy dependencies**: `Identity` uses native `argon2`, and 5 services instantiate `PrismaClient` without serverless connection pooling (`PgBouncer` / Prisma Accelerate).

**Recommended Strategy:** **Architecture B (Hybrid)** — deploy the **React + Vite frontend on Vercel** (free, global CDN, optional `/api/*` edge rewrites) and run the **6 backend microservices on a free container/VM host** (or consolidated Node process / free-tier Docker host like **Oracle Cloud Always Free VM**, **Render**, or **Koyeb**), paired with managed free-tier databases (**Neon / Supabase** for PostgreSQL, **MongoDB Atlas M0**, **Upstash Redis**).

---

## 1. Compatibility Findings for All Seven Applications

### 1.1 Frontend (`frontend/`)
- **Stack:** React + Vite 8, `createBrowserRouter` (`frontend/src/app/router.tsx`), static SPA build (`dist/`).
- **API Routing (`frontend/src/services/api-client.ts`):** Uses `import.meta.env.VITE_*_API_URL` with fallback to relative paths (`/api/identity`, `/api/gateway`, `/api/privacy`, `/api/policy`, `/api/model`, `/api/audit`).
- **Vercel Compatibility:** **High (Native fit)**, with two configuration gaps:
  1. **No `vercel.json` SPA rewrite:** Refreshing routes like `/login`, `/get-started`, or `/overview` will return `404` on Vercel without a catch-all rewrite to `/index.html`.
  2. **Vite `server.proxy` is dev-only:** In production on Vercel, `/api/*` relative paths will 404 unless either `vercel.json` proxies `/api/<service>/(.*)` to the backend host(s) or `VITE_*_API_URL` build variables point to the live backend URLs.

### 1.2 Identity Service (`Identity/`)
- **Entry Points:** `src/app.ts` exports `app`; `src/server.ts` calls `app.listen(config.port)`.
- **Database:** Prisma (`@prisma/client`) with `global.prismaGlobal` caching (`Identity/src/config/database.ts`). Does **not** use Redis in application code (despite `REDIS_URL` in `docker-compose.prod.yml`).
- **Auth & Dependencies:** Issues/verifies JWTs, hashes passwords with **`argon2`** (native C++ addon), includes **`soap`**, `swagger-ui-express`, and `"aegis-ai-platform": "file:.."`.
- **Vercel Compatibility:** **Partial / Conditional.**
  - *Blockers:* `"aegis-ai-platform": "file:.."` fails isolated installs; `argon2` native binary requires Linux x64 glibc compatibility on Vercel's Node runtime; `swagger-ui-express` + `fs.readFileSync('../openapi/identity-service.yaml')` requires `includeFiles` bundling in `vercel.json`; Prisma requires a pooled connection string (`?pgbouncer=true`) to avoid exhausting Postgres `max_connections` across lambda instances.

### 1.3 AI Gateway (`AIGateway/`)
- **Entry Points:** `src/app.js` exports `app`; `src/server.js` calls `initRedisClient()` then `app.listen(env.port)`.
- **Redis & State (`AIGateway/src/config/redis.js`):**
  - Calls `initRedisClient()` **only** in `server.js` — importing `app` in a Vercel Function skips Redis initialization entirely, silently falling back to `InMemoryFallbackStore` (`new Map()`).
  - In serverless, an in-memory `Map` is isolated per container instance and destroyed on recycle, breaking distributed rate limiting and idempotency keys.
  - `IdentityClient` (`AIGateway/src/clients/identityClient.js`) also uses an in-memory `Map` (30s token cache) that loses hit rate across cold starts.
- **Inter-Service Orchestration:** Synchronous pipeline (`requestPipeline.service.js`) sequentially awaits `Identity` → `PrivacyScanner` → `PolicyApproval` → `ModelProvider` → `SecurityAudit` (multiple `await this.audit.emitSecurityEvent(...)` calls).
- **Timeouts:** `REQUEST_TIMEOUT_MS=15000` (15s), which exceeds Vercel Hobby's default 10s timeout.
- **Vercel Compatibility:** **Low (Poor fit without refactoring).**

### 1.4 Privacy Scanner (`PrivacyScanner/`)
- **Entry Points:** `src/app.js` exports `app`; `src/server.js` calls `app.listen(env.port)`.
- **Database:** Prisma singleton (`let prismaInstance = null` in `src/config/database.js`).
- **Behavior:** Stateless PII regex scanning + DB rule lookup; no background workers or timers.
- **Vercel Compatibility:** **Moderate (Technically feasible with fixes).** Needs `file:..` removed, OpenAPI YAML bundled, and pooled Postgres URL. Still adds a network + cold-start hop to `AIGateway`.

### 1.5 Policy & Approval (`PolicyApproval/`)
- **Entry Points:** `src/app.js` exports `app`; `src/server.js` calls `app.listen(env.port)`.
- **Database:** Prisma singleton (`let prismaInstance = null` in `src/config/database.js`).
- **Behavior:** Stateless policy evaluation + approval persistence; no background jobs.
- **Vercel Compatibility:** **Moderate (Technically feasible with fixes).** Same requirements as `PrivacyScanner` (`file:..` removal, OpenAPI YAML bundling, pooled Postgres).

### 1.6 Model Provider (`ModelProvider/`)
- **Entry Points:** `src/app.js` exports `app`; `src/server.js` calls `app.listen(env.port)`.
- **Database:** Prisma singleton (`let prismaInstance = null` in `src/config/database.js`).
- **Timeouts & Outbound Calls:** Calls OpenAI, Anthropic, Gemini, and Groq APIs with `PROVIDER_TIMEOUT_MS=30000` (30s).
- **Vercel Compatibility:** **Low on Vercel Hobby.** LLM completions frequently take 5–25+ seconds; Vercel Hobby's 10s default function limit causes `504 FUNCTION_INVOCATION_TIMEOUT` unless Fluid Compute (up to 60s on Hobby) is enabled and `maxDuration` is configured.

### 1.7 Security Audit (`SecurityAudit/`)
- **Entry Points:** `src/app.js` exports `app`; `src/server.js` runs `await database.connect()` and `await auditEventRepository.initIndexes()` **before** `app.listen(env.port)`.
- **Database (`SecurityAudit/src/config/database.js`):** Uses `mongodb` `MongoClient` (`maxPoolSize: 20`). If `app` is invoked directly by a Vercel Function without calling `database.connect()`, `getEventsCollection()` returns `null` and requests fail.
- **Vercel Compatibility:** **Low without refactoring.** Requires lazy connection middleware (`await database.connect()` cached across invocations), reduced `maxPoolSize` (e.g., `5`) to protect MongoDB Atlas M0's 500-connection limit, and moving `initIndexes()` to a one-time setup script instead of per-cold-start execution.

---

## 2. Summary Compatibility Matrix

| Application | Persistent State | Startup Side Effects | Vercel Serverless Fit | Primary Blockers |
|---|---|---|---|---|
| **frontend** | None | None | **Ready (with `vercel.json`)** | Missing SPA rewrite + prod `/api/*` routing |
| **Identity** | None (DB-backed) | None in `app.ts` | **Conditional** | `file:..` dep, `argon2` native binary, Prisma pooling |
| **AIGateway** | Redis + in-mem `Map` fallback | `initRedisClient()` in `server.js` | **Poor** | `initRedisClient()` skipped, ephemeral `Map`, >10s pipeline |
| **PrivacyScanner** | None (DB-backed) | None in `app.js` | **Conditional** | `file:..` dep, Prisma pooling, added hop latency |
| **PolicyApproval** | None (DB-backed) | None in `app.js` | **Conditional** | `file:..` dep, Prisma pooling, added hop latency |
| **ModelProvider** | None (DB-backed) | None in `app.js` | **Poor (Hobby tier)** | `30000ms` LLM timeout vs 10s Hobby limit, `file:..` dep |
| **SecurityAudit** | MongoDB pool (`20`) | `connect()` + `initIndexes()` in `server.js` | **Poor** | Uninitialized DB if `server.js` bypassed, M0 pool exhaustion |

---

## 3. Architecture Comparison: Vercel-First (A) vs. Hybrid (B)

| Dimension | Architecture A: Vercel-First (Frontend + 6 Vercel Functions) | Architecture B: Hybrid (Frontend on Vercel + Backend on Container/VM Host) |
|---|---|---|
| **Free-Tier Suitability** | **Poor.** 6 separate Vercel projects/functions hit Hobby limits (10s default timeout, 12-function-per-project cap if monorepo, strict bandwidth/invocation quotas). | **Strong.** Vercel Hobby hosts the SPA for free; a free container/VM host runs the 6 Node services natively without serverless rewrites. |
| **Deployment Complexity** | **High.** Requires serverless wrappers (`api/index.js`) for all 6 services, removing `file:..`, configuring Prisma pooling, lazy Mongo/Redis init, and 6+ `vercel.json` configs. | **Low–Moderate.** Existing `server.js`, `Dockerfile`s, `initRedisClient()`, `MongoClient` pooling, and `app.listen()` work **unchanged**. |
| **Cold-Start Behavior** | **Severe.** A single AI request crosses up to 5–6 services sequentially (`Gateway` → `Identity` → `Privacy` → `Policy` → `Model` → `Audit`), compounding cold starts (3–8s+ overhead). | **Minimal / None** on always-on VMs (Oracle Always Free); predictable single-container wake on PaaS free tiers (Render/Koyeb). |
| **DB Connection Management** | **Fragile.** Each serverless instance opens its own Prisma/Mongo/Redis pools, risking connection exhaustion on free-tier PostgreSQL and MongoDB M0. | **Clean.** Long-lived Node processes maintain steady, bounded connection pools (`PrismaClient`, `MongoClient`, `ioredis`). |
| **Internal Service Comm.** | **Public Internet Hops.** Every service-to-service call traverses public HTTPS + TLS + Vercel edge routing, increasing latency and attack surface. | **Localhost / Private Network.** Services communicate over `localhost` or Docker internal DNS (`aegis_internal`) with near-zero latency. |
| **Security** | Exposes all 6 microservice endpoints publicly; `X-Internal-Service-Key` travels over public internet between Vercel URLs. | Only the reverse proxy / API gateway needs public exposure; internal services and `X-Internal-Service-Key` stay on private network/localhost. |
| **Long-Term Reliability** | High risk of `504` timeouts on LLM calls and connection-limit errors under traffic spikes. | Matches the existing production design (`docker-compose.prod.yml`) with zero architectural drift. |

---

## 4. Required Code & Configuration Changes

### Option 1: Recommended — Architecture B (Hybrid)
*Preserves all 6 backend services and `docker-compose.prod.yml` untouched.*

1. **Add root `frontend/vercel.json`** (or root `vercel.json` with `frontend` root directory):
   - SPA fallback rewrite (`/(.*) → /index.html`).
   - Optionally rewrite `/api/identity/:path*`, `/api/gateway/:path*`, `/api/privacy/:path*`, `/api/policy/:path*`, `/api/model/:path*`, `/api/audit/:path*` to the backend host URL(s) so the frontend remains same-origin without exposing backend URLs or fighting CORS.
2. **Backend `CORS_ORIGINS`:** Set to your Vercel production domain (e.g., `https://aegis-ai.vercel.app`) if calling backend URLs directly via `VITE_*_API_URL`.
3. **Database URLs:** Point the 5 Postgres URLs, `MONGODB_URI`, and `REDIS_URL` to your external managed free-tier databases (with TLS enabled).

### Option 2: If Forcing Architecture A (Vercel-First)
*Not recommended, but required if you insist on running backends on Vercel Functions:*

1. Remove `"aegis-ai-platform": "file:.."` from all 6 backend `package.json` files.
2. Add `api/[...route].js` (or `api/index.js`) serverless entrypoints importing `app` in all 6 services, plus per-service `vercel.json` with `includeFiles: ["openapi/**"]` and `maxDuration: 60` (requires Fluid Compute).
3. Refactor `AIGateway/src/config/redis.js` to use HTTP-based **Upstash Redis (`@upstash/redis`)** or lazily connect/cache `ioredis` inside `app.js` middleware instead of `server.js`.
4. Refactor `SecurityAudit` to lazily call `await database.connect()` in Express middleware (removing `initIndexes()` from request path) and reduce `maxPoolSize` from `20` to `5`.
5. Configure **PgBouncer / connection pooling** (`?pgbouncer=true&connection_limit=1`) on all 5 PostgreSQL `DATABASE_URL`s.

---

## 5. Recommended Architecture & Free Hosting Providers

**Recommendation:** **Architecture B (Hybrid)**

| Component | Recommended Free Provider | Free-Tier Limits & Notes |
|---|---|---|
| **Frontend (React + Vite)** | **Vercel (Hobby)** | 100 GB bandwidth/mo, automatic GitHub CI/CD, global CDN, custom domains + free SSL. Non-commercial/personal use. |
| **6 Backend Services + Nginx** | **Oracle Cloud Always Free (ARM VM)** *(Best)* or **Render / Koyeb** *(Easiest)* | **Oracle Always Free:** Up to 4 ARM OCPUs & 24 GB RAM — runs the entire `docker-compose.prod.yml` (all 6 services + Nginx) with **zero cold starts** and private `aegis_internal` networking. **Render Free:** 750 hrs/mo per web service, sleeps after 15 min inactivity (30–50s cold wake); **Koyeb Free:** 1–2 small containers free. |
| **PostgreSQL (5 DBs)** | **Neon** (Free) or **Supabase** (Free) | **Neon:** 0.5 GB storage, supports multiple databases in one project (`aegis_identity`, `aegis_gateway`, `aegis_privacy`, `aegis_policy`, `aegis_model`), built-in PgBouncer pooler. |
| **MongoDB (`aegis_audit`)** | **MongoDB Atlas M0** | 512 MB storage, shared RAM, 500 max connections, TLS required. |
| **Redis** | **Upstash Redis** (Free) | 256 MB storage, 500K commands/month, TLS (`rediss://`) compatible with `ioredis`. |

> **Important Note on Render/Koyeb Free Tiers:** If you host 6 separate free web services on Render, free-tier sleep (after 15 min idle) will cause cascading cold-start timeouts just like serverless. On a single free container/VM (e.g., Oracle Always Free VM running `docker-compose.prod.yml` without the DB containers, or a single container running `npm run start:services`), inter-service calls stay on `localhost` / Docker internal DNS.

---

## 6. Environment Variables Needed by Each Deployment

### Vercel (Frontend Project — Build & Runtime)
*(Only needed if NOT using `vercel.json` `/api/*` proxy rewrites; never place secrets in `VITE_*` variables)*
- `VITE_IDENTITY_API_URL`
- `VITE_GATEWAY_API_URL`
- `VITE_PRIVACY_API_URL`
- `VITE_POLICY_API_URL`
- `VITE_MODEL_API_URL`
- `VITE_AUDIT_API_URL`

### Backend Microservices (All Secrets Kept Server-Side Only)
- **Shared across services:** `NODE_ENV=production`, `CORS_ORIGINS=https://<your-vercel-domain>`, `JWT_ACCESS_SECRET` (≥32 chars), `JWT_ISSUER=aegis-identity-service`, `JWT_AUDIENCE=aegis-gateway`, `INTERNAL_SERVICE_KEY` (≥32 chars).
- **Identity (`3000`):** `IDENTITY_DATABASE_URL`, `JWT_REFRESH_SECRET`, `ADMIN_BOOTSTRAP_KEY`.
- **AIGateway (`3001`):** `GATEWAY_DATABASE_URL`, `REDIS_URL` (`rediss://...`), `IDENTITY_SERVICE_URL`, `PRIVACY_SCANNER_URL`, `POLICY_SERVICE_URL`, `MODEL_PROVIDER_SERVICE_URL`, `SECURITY_AUDIT_SERVICE_URL`.
- **PrivacyScanner (`3002`):** `PRIVACY_DATABASE_URL`, `PRIVACY_JWT_SECRET`, `PRIVACY_JWT_ISSUER`, `PRIVACY_JWT_AUDIENCE`, `IDENTITY_SERVICE_URL`.
- **PolicyApproval (`3003`):** `POLICY_DATABASE_URL`, `POLICY_JWT_SECRET`, `POLICY_JWT_ISSUER`, `POLICY_JWT_AUDIENCE`, `IDENTITY_SERVICE_URL`, `AI_GATEWAY_URL`, `PRIVACY_SCANNER_URL`.
- **ModelProvider (`3004`):** `MODEL_DATABASE_URL`, `MODEL_JWT_SECRET`, `MODEL_JWT_ISSUER`, `MODEL_JWT_AUDIENCE`, `MODEL_PROVIDER_ENCRYPTION_KEY` (64 hex chars), `IDENTITY_SERVICE_URL`, `AI_GATEWAY_URL`, and at least one provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`).
- **SecurityAudit (`3005`):** `MONGODB_URI`, `MONGODB_DATABASE=aegis_audit`, `JWT_SECRET`, `IDENTITY_SERVICE_URL`, `AI_GATEWAY_URL`.

---

## 7. Recommended Deployment Order

1. **Provision External Databases:**
   - Create 5 databases on **Neon** (`aegis_identity`, `aegis_gateway`, `aegis_privacy`, `aegis_policy`, `aegis_model`) with least-privilege roles.
   - Create **MongoDB Atlas M0** cluster + `aegis_audit` user (`readWrite`).
   - Create **Upstash Redis** database and copy `rediss://` URI.
2. **Run Prisma Migrations:**
   - Execute `npx prisma migrate deploy` for each of the 5 PostgreSQL services against the Neon URLs.
3. **Deploy Backend Microservices + Reverse Proxy (Architecture B):**
   - Deploy the 6 services (plus Nginx reverse proxy if using Docker Compose on a free VM) with internal service URLs and `CORS_ORIGINS` configured.
   - Verify `/health/ready` returns `200 OK` for all 6 services.
4. **Deploy Frontend to Vercel:**
   - Connect GitHub repo `neha-nupur/AegisAi_Gateway` with Root Directory = `frontend`, Framework = `Vite`, Build Command = `npm run build`, Output Directory = `dist`.
   - Configure `vercel.json` for SPA fallback + `/api/*` rewrites (or set `VITE_*_API_URL` build vars).
5. **Bootstrap Admin & Seed Models:**
   - Run `Identity` admin bootstrap and `ModelProvider` model seeding against production DBs.

---

## 8. Post-Deployment Testing Plan

1. **Frontend SPA Routing:** Load `/`, `/login`, `/get-started`, and hard-refresh (`F5`) on `/login` and `/overview` to confirm no `404` errors.
2. **Service Readiness:** Verify `GET /api/<service>/health/ready` returns `200 OK` (confirms PostgreSQL, Redis, and MongoDB Atlas connectivity).
3. **Auth Flow:** Register a new organization via `/get-started`, log in via `/login`, refresh the page (verify token refresh rotation), and check `login_attempts` in PostgreSQL.
4. **End-to-End AI Pipeline:** Submit a prompt in `/playground` containing synthetic PII (e.g., an email or SSN pattern) to verify `AIGateway` → `Identity` → `PrivacyScanner` → `PolicyApproval` → `ModelProvider` → `SecurityAudit` trace persistence in MongoDB.
5. **Security Checks:** Confirm HTTPS only, valid CORS headers (rejecting unknown origins), and zero secrets in browser DevTools/bundle.

---

## 9. Risks & Fallback Strategy

| Risk | Impact | Mitigation / Fallback |
|---|---|---|
| **Vercel Hobby 10s Timeout** (if using Architecture A) | LLM calls and multi-hop requests fail with `504`. | Use Architecture B (container/VM host) for backends; never put `AIGateway` or `ModelProvider` on 10s serverless functions. |
| **Free-Tier Sleep / Cold Starts** (Render/Koyeb) | First request after 15 min idle fails or times out. | Prefer Oracle Cloud Always Free VM (no sleep) or set up an external health-check ping during active demos. |
| **PostgreSQL / MongoDB Connection Exhaustion** | `Too many clients` errors under concurrent load. | Use Neon's pooled connection string (`-pooler`) for Prisma and keep `MongoClient` `maxPoolSize <= 10`. |
| **Vercel Free Plan Commercial Restriction** | Vercel Hobby prohibits commercial usage. | Keep deployment strictly for personal/academic/portfolio use, or upgrade to Pro if commercialized. |
| **Fallback Architecture** | If Vercel edge rewrites hit payload/timeout limits on `/api/gateway`. | Point `VITE_*_API_URL` directly to the backend reverse proxy domain (e.g., `https://api.<your-domain>`) with strict `CORS_ORIGINS`. |
