# AegisAI Gateway — Render Single-Process Consolidation Implementation Report

> **Date:** 2026-11-30  
> **Scope:** Local implementation and verification only (nothing deployed to Render/Vercel, nothing pushed to GitHub)  

---

## 1. Files Created and Modified

### Created
- [`server.unified.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/server.unified.js) — Unified single-process Node.js entrypoint that:
  - Loads `.env` (and `Identity/.env` fallback for local development without overwriting existing env vars).
  - Sets internal loopback service URLs (`IDENTITY_SERVICE_URL`, `AI_GATEWAY_URL`, `AIGATEWAY_SERVICE_URL`, `PRIVACY_SCANNER_URL`, `POLICY_SERVICE_URL`, `MODEL_PROVIDER_SERVICE_URL`, `SECURITY_AUDIT_SERVICE_URL`) to `http://127.0.0.1:${PORT}/api/<service>` before importing service configs.
  - Initializes `AIGateway` Redis (`initRedisClient()`) and awaits `SecurityAudit` MongoDB connection (`database.connect()`) + index initialization (`auditEventRepository.initIndexes()`) before listening.
  - Mounts all 6 Express applications under `/api/identity`, `/api/gateway`, `/api/privacy`, `/api/policy`, `/api/model`, and `/api/audit`.
  - Exposes unified `/health/live` and `/health/ready` (checking all 5 PostgreSQL databases, Redis, and MongoDB).
  - Binds `0.0.0.0:${PORT}` (default `10000`) with `trust proxy = 1`.
  - Handles graceful `SIGINT`/`SIGTERM` shutdown across the HTTP server, all 5 Prisma clients, Redis, and MongoDB.
- [`Dockerfile.render`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/Dockerfile.render) — Multi-stage `node:24-alpine` production image that installs production dependencies for all 6 services, generates all 5 Prisma clients, builds `Identity` TypeScript, sets `NODE_OPTIONS="--max-old-space-size=256"`, runs as non-root `node` user on `PORT=10000`, and starts `node server.unified.js` (without running migrations on every boot).
- [`scripts/migrate-all.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/scripts/migrate-all.js) — Sequential `prisma migrate deploy` runner across all 5 PostgreSQL services (`Identity` → `AIGateway` → `PrivacyScanner` → `PolicyApproval` → `ModelProvider`) to avoid concurrent memory spikes.
- [`frontend/vercel.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/frontend/vercel.json) — Vercel Vite build & SPA catch-all rewrite configuration (`/(.*) -> /index.html`).

### Modified
- [`package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/package.json) — Added `"start:unified"` and `"migrate:deploy:all"` scripts.
- [`SecurityAudit/src/config/env.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/SecurityAudit/src/config/env.js) & [`SecurityAudit/src/config/database.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/SecurityAudit/src/config/database.js) — Made MongoDB `maxPoolSize` configurable via `MONGODB_MAX_POOL_SIZE` (default `5`, down from `20`).
- Removed unused `"aegis-ai-platform": "file:.."` dependency (verified 0 imports in source code) and updated `package-lock.json` in:
  - [`Identity/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/Identity/package.json)
  - [`AIGateway/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/AIGateway/package.json)
  - [`PrivacyScanner/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/PrivacyScanner/package.json)
  - [`PolicyApproval/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/PolicyApproval/package.json)
  - [`ModelProvider/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/ModelProvider/package.json)
  - [`SecurityAudit/package.json`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/SecurityAudit/package.json)

> **Preserved unchanged:** All existing per-service `Dockerfile`s, `docker-compose.prod.yml`, `docker-compose.infra.yml`, `nginx/nginx.conf`, Prisma schemas/migrations, and `npm start` local dev scripts.

---

## 2. Architecture & Routing Details

| Route Prefix | Mounted Service | Backing Store |
|---|---|---|
| `GET /health/live` | Unified Liveness | Process check |
| `GET /health/ready` | Unified Readiness | 5× PostgreSQL + Redis + MongoDB |
| `/api/identity/*` | Identity Service (`Identity/dist/app.js`) | PostgreSQL (`IDENTITY_DATABASE_URL`) |
| `/api/gateway/*` | AI Gateway (`AIGateway/src/app.js`) | PostgreSQL (`GATEWAY_DATABASE_URL`) + Redis (`REDIS_URL`) |
| `/api/privacy/*` | Privacy Scanner (`PrivacyScanner/src/app.js`) | PostgreSQL (`PRIVACY_DATABASE_URL`) |
| `/api/policy/*` | Policy & Approval (`PolicyApproval/src/app.js`) | PostgreSQL (`POLICY_DATABASE_URL`) |
| `/api/model/*` | Model Provider (`ModelProvider/src/app.js`) | PostgreSQL (`MODEL_DATABASE_URL`) |
| `/api/audit/*` | Security Audit (`SecurityAudit/src/app.js`) | MongoDB (`MONGODB_URI`, `maxPoolSize=5`) |

---

## 3. Commands Executed & Verification Results

### 3.1 Dependency Sync, TypeScript Build & Docker Build
- `npm --prefix <service> install --package-lock-only`: **Passed** across all 6 services.
- `npm --prefix Identity run build` (`rimraf dist && tsc`): **Passed** (`exit 0`).
- `docker build -f Dockerfile.render -t aegis-render-unified .`: **Passed** (`exit 0`, built `aegis-render-unified:latest` including all 6 `npm ci`, 5 `prisma generate`, and Identity TypeScript compilation).

### 3.2 Per-Service Unit Tests (`npm run test:unit` inside each service)
| Service | Suites | Tests | Status |
|---|---|---|---|
| **Identity** | 4 / 4 | 36 / 36 | ✅ Passed |
| **AIGateway** | 4 / 4 | 27 / 27 | ✅ Passed |
| **PrivacyScanner** | 5 / 5 | 44 / 44 | ✅ Passed |
| **PolicyApproval** | 3 / 3 | 25 / 25 | ✅ Passed |
| **ModelProvider** | 4 / 4 | 24 / 24 | ✅ Passed |
| **SecurityAudit** | 3 / 3 | 16 / 16 | ✅ Passed |
| **Total** | **23 / 23** | **172 / 172** | ✅ **All Passed** |

### 3.3 Unified Server Live Functional Verification (`node server.unified.js` on `PORT=10010`)
- **`GET /health/ready`**: `200 UP` — `identityDb: true`, `gatewayDb: true`, `redis: true`, `privacyDb: true`, `policyDb: true`, `modelDb: true`, `auditMongo: true`.
- **`GET /health/live`**: `200 UP` (`mode: "unified-single-process"`, all 6 services listed).
- **All 6 mounted prefixes (`/api/<service>/health/live`)**: All returned `200 OK`.
- **Auth (`Identity`)**: `POST /api/identity/v1/auth/register` → `201 Created` (JWT issued); `GET /api/identity/v1/auth/me` → `200 OK`.
- **Models (`ModelProvider`)**: `GET /api/model/v1/models` → `200 OK`.
- **AI Gateway Pipeline & Redis Idempotency**:
  - `POST /api/gateway/v1/ai-requests` (request 1) → reached pipeline; returned `502 BAD_GATEWAY` only because test payload requested `gemini-2.5-flash` (not configured in default model list); replay with same `Idempotency-Key` returned `202 ACCEPTED` with the cached initial `requestId`.
  - `POST /api/gateway/v1/ai-requests` (PII payload with default model) → `202 ACCEPTED`.
- **Security Audit (`MongoDB`)**: `GET /api/audit/v1/traces/:traceId` → `200 OK` (`2` persisted audit events returned).
- **Graceful Shutdown**: Responded cleanly to `SIGTERM`.

---

## 4. Actual Local Memory Measurements

Measured via Windows `Win32_Process` (`WorkingSetSize`) on the running `server.unified.js` process (`NODE_OPTIONS="--max-old-space-size=256"`) connected to live PostgreSQL, Redis, and MongoDB:

| State | Process Count | Child Prisma Processes | Measured Total RSS |
|---|---|---|---|
| **Idle (all 6 apps + DBs/Redis/Mongo ready)** | 1 (`node.exe`) | 0 (Prisma 6 uses in-process N-API library engine) | **130.50 MB** |
| **Post-Load (after auth, gateway, idempotency, audit queries)** | 1 (`node.exe`) | 0 | **154.16 MB** |

*(Note: Windows Node.js RSS includes Windows DLL overhead; Linux `node:24-alpine` container RSS should also be monitored on Render, as Alpine musl/glibc differences and concurrent `argon2` hashing add memory under load.)*

---

## 5. Remaining Blockers / Caveats

1. **External Managed Databases Must Be Provisioned Before Render Deploy:** Render Free has no persistent local DBs. You need Neon (5 PostgreSQL DBs), MongoDB Atlas M0 (`aegis_audit`), and Upstash Redis (`rediss://`).
2. **Sequential Migrations Must Be Run Against Production DBs:** Run `node scripts/migrate-all.js` as a Render Pre-Deploy command (or once from CI/local against production DB URLs) — do not run it concurrently.
3. **Render Free 15-Minute Spin-Down:** Free Web Services sleep after 15 minutes of inactivity (~30–50s wake latency).
4. **Full Container Runtime Test on Linux:** `Dockerfile.render` built cleanly (`exit 0`), though running the built container against external Neon/Atlas/Upstash credentials remains to be verified during deployment.

---

## 6. Exact Render & Vercel Configuration Required Later

### Render Web Service (Docker)
- **Root Directory:** `.` (repo root)
- **Dockerfile Path:** `Dockerfile.render`
- **Health Check Path:** `/health/ready` (or `/health/live` if you want health checks to pass even during transient external DB blips)
- **Pre-Deploy Command (if on paid plan) / Initial Migration:** `node scripts/migrate-all.js` *(on Render Free, run `node scripts/migrate-all.js` once locally against your Neon DB URLs before starting the service)*
- **Required Environment Variables (set in Render Dashboard, never in Git):**
  - `NODE_ENV=production`
  - `NODE_OPTIONS=--max-old-space-size=256`
  - `CORS_ORIGINS=https://<your-vercel-domain>`
  - `IDENTITY_DATABASE_URL`, `GATEWAY_DATABASE_URL`, `PRIVACY_DATABASE_URL`, `POLICY_DATABASE_URL`, `MODEL_DATABASE_URL` (Neon pooled URLs)
  - `REDIS_URL` (Upstash `rediss://...`)
  - `MONGODB_URI` (MongoDB Atlas M0 URI), `MONGODB_DATABASE=aegis_audit`, `MONGODB_MAX_POOL_SIZE=5`
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ISSUER=aegis-identity-service`, `JWT_AUDIENCE=aegis-gateway`
  - `ADMIN_BOOTSTRAP_KEY`, `INTERNAL_SERVICE_KEY`, `MODEL_PROVIDER_ENCRYPTION_KEY` (64 hex chars)
  - At least one AI provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`)

### Vercel Frontend Project
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Environment Variables:**
  - `VITE_IDENTITY_API_URL=https://<your-render-service>.onrender.com/api/identity`
  - `VITE_GATEWAY_API_URL=https://<your-render-service>.onrender.com/api/gateway`
  - `VITE_PRIVACY_API_URL=https://<your-render-service>.onrender.com/api/privacy`
  - `VITE_POLICY_API_URL=https://<your-render-service>.onrender.com/api/policy`
  - `VITE_MODEL_API_URL=https://<your-render-service>.onrender.com/api/model`
  - `VITE_AUDIT_API_URL=https://<your-render-service>.onrender.com/api/audit`
