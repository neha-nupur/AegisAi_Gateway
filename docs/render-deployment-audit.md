# AegisAI Gateway — Render Free Plan Deployment Audit

> **Status:** Audit Only (no files modified, nothing pushed to GitHub)  
> **Target:** Render Free Docker Web Service (512 MB RAM, 0.1 CPU, single `$PORT`)  
> **Date:** 2026-11-30  

---

## 1. Executive Verdict

- **Can `docker-compose.prod.yml` run as-is as one Render Docker Web Service?** **No.** Render Web Services run a single container built from a single `Dockerfile`, not a multi-container Compose stack (`postgres`, `redis`, `mongo`, 6 backend services, `frontend`, `reverse-proxy`).
- **Is one Render Free instance (512 MB RAM) realistically sufficient for all 6 backend services running together?** **No.** Running 6 separate Node.js 24 processes + 5 separate Prisma Query Engine binaries + Nginx inside 512 MB RAM will exceed memory limits (`OOMKilled` / exit code `137`), especially during startup `prisma migrate deploy` or concurrent AI requests.

---

## 2. What Is Already Deployment-Ready

- **Multi-stage Dockerfiles:** All 6 backend services (`Identity`, `AIGateway`, `PrivacyScanner`, `PolicyApproval`, `ModelProvider`, `SecurityAudit`) and `frontend` use `node:24-alpine` / `nginx:1.27-alpine` multi-stage builds with non-root users (`node` or `appuser`) and `.dockerignore` files.
- **Health Checks & Ports:** Every backend Dockerfile exposes its service port (`3000`–`3005`) and defines a `HEALTHCHECK` against `/health/live`. `frontend/Dockerfile` exposes port `80` and checks `/health`.
- **Reverse Proxy Routing:** `nginx/nginx.conf` already strips `/api/<service>/` prefixes for all 6 services (`/api/identity/`, `/api/gateway/`, `/api/privacy/`, `/api/policy/`, `/api/model/`, `/api/audit/`), forwards `X-Forwarded-*` headers, and serves `/proxy-health`.
- **Frontend SPA Configuration:** `frontend/nginx.conf` includes SPA fallback (`try_files $uri $uri/ /index.html`), `/assets/` immutable caching, and security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`).
- **Database Migrations & Security:**
  - Prisma initial migrations (`20261130000000_init`) exist for all 5 PostgreSQL services.
  - Production CORS validation in all 6 services already rejects wildcard `*`.
  - `SecurityAudit` fails closed on MongoDB connection errors and returns `503` on `/health/ready` when disconnected.
  - `AIGateway` supports `REDIS_URL` (`ioredis`) with TLS-compatible connection string handling.

---

## 3. Infrastructure, Startup & Port Inspection

| Component | Port | Startup Command | Database / State |
|---|---|---|---|
| **Identity** | `3000` | `prisma migrate deploy && node dist/server.js` | PostgreSQL (`aegis_identity`) via Prisma |
| **AIGateway** | `3001` | `prisma migrate deploy && node src/server.js` | PostgreSQL (`aegis_gateway`) + Redis (`initRedisClient()`) |
| **PrivacyScanner** | `3002` | `prisma migrate deploy && node src/server.js` | PostgreSQL (`aegis_privacy`) via Prisma |
| **PolicyApproval** | `3003` | `prisma migrate deploy && node src/server.js` | PostgreSQL (`aegis_policy`) via Prisma |
| **ModelProvider** | `3004` | `prisma migrate deploy && node src/server.js` | PostgreSQL (`aegis_model`) via Prisma |
| **SecurityAudit** | `3005` | `node src/server.js` (`connect()` + `initIndexes()` pre-listen) | MongoDB (`aegis_audit`, `maxPoolSize: 20`) |
| **frontend** | `80` | `nginx -g "daemon off;"` | Static SPA (`dist/`) |
| **reverse-proxy** | `80/443` | `nginx:1.27-alpine` | Routes `/` + `/api/*` via Docker DNS |

### Database Configuration (`docker-compose.prod.yml`)
- `postgres:16-alpine`, `redis:7-alpine`, and `mongo:7.0` are configured for internal Docker network `aegis_internal` with persistent volumes and init scripts (`scripts/init-databases.sh`, `scripts/init-mongo.js`).
- **Render incompatibility:** Render Free Web Services have **no persistent disk** and **no Docker Compose**. All three databases must be hosted externally (e.g., **Neon** for the 5 PostgreSQL databases, **MongoDB Atlas M0** for `aegis_audit`, and **Upstash Redis** for Redis).

---

## 4. Expected RAM Usage on Render Free (512 MB)

Running all 6 backend services as separate OS processes inside one 512 MB Render Free container breaks down as follows:

| Process / Component | Estimated Idle RSS | Under Load / Startup Spike |
|---|---|---|
| 6 × Node.js 24 Express processes (`~50–70 MB` each) | ~300–420 MB | ~480–700 MB |
| 5 × Prisma Query Engine binaries (`~25–45 MB` each) | ~125–225 MB | ~175–275 MB |
| 5 × `prisma migrate deploy` CLI at boot (if concurrent) | — | +300–500 MB transient spike |
| Process supervisor (`concurrently` / shell) + `nginx` | ~30–50 MB | ~40–60 MB |
| **Total Expected RAM** | **~455–695 MB** | **~700–1,200+ MB** |

### Verdict on 512 MB RAM
**Not sufficient.** Even at idle with zero traffic, 6 separate Node.js processes plus 5 Prisma engines sit right at or above the 512 MB ceiling. Any concurrent `prisma migrate deploy` on boot, `argon2` password hashing in `Identity`, or AI Gateway request fan-out will trigger an immediate Linux OOM kill (`Exit 137`).

---

## 5. Deployment Blockers

1. **Multi-Container Compose Not Supported on Render Web Service:** Render requires a single `Dockerfile` per Web Service. `docker-compose.prod.yml` cannot be deployed directly as one Render service.
2. **512 MB RAM Limit Exceeded by 6 Separate Processes:** Six independent Node.js + 5 Prisma Engine processes cannot reliably run inside one 512 MB Free container.
3. **`"aegis-ai-platform": "file:.."` in All 6 Backend `package.json` Files:**
   - Every backend `package.json` (`Identity`, `AIGateway`, `PrivacyScanner`, `PolicyApproval`, `ModelProvider`, `SecurityAudit`) declares `"aegis-ai-platform": "file:.."`.
   - Isolated `docker build` commands inside each service directory (`COPY package*.json ./` → `RUN npm ci`) will fail because `..` resolves to `/usr/src` inside the container, where no root `package.json` exists.
4. **Hardcoded Docker DNS Service URLs:** `docker-compose.prod.yml` and `nginx/nginx.conf` rely on Docker Compose DNS (`http://identity:3000`, `http://ai-gateway:3001`, etc.). Inside a single container, services must talk over `127.0.0.1:<port>` (or in-process).
5. **Single Exposed `$PORT` on Render:** Render routes all external HTTP traffic to a single `$PORT` (default `10000`). `nginx/nginx.conf` currently hardcodes `listen 80;`.
6. **External Databases Required:** Render Free provides no built-in MongoDB, no multi-DB persistent Postgres inside a Docker Web Service, and free Render PostgreSQL expires after 30 days.
7. **Cold-Start Spin-Down (15-min Idle):** Render Free Web Services sleep after 15 minutes of inactivity. Running `prisma migrate deploy` for 5 databases on every wake adds 10–25s+ startup latency, risking Render's health-check timeout.

---

## 6. What Needs to Change (Options)

### Option A: Single-Process Consolidated Backend on Render Free + Frontend on Vercel *(Fits 512 MB RAM)*
1. Host `frontend/` on **Vercel** (0 MB RAM used on Render) with `vercel.json` SPA + `/api/*` rewrites to Render.
2. Remove `"aegis-ai-platform": "file:.."` from all 6 backend `package.json` files.
3. Create a single root `Dockerfile` + unified Node entrypoint that mounts all 6 Express `app` instances on **one Express server** listening on `process.env.PORT` (`/api/identity`, `/api/gateway`, `/api/privacy`, `/api/policy`, `/api/model`, `/api/audit`), initializing `AIGateway` Redis and `SecurityAudit` MongoDB once at startup:
   - Reduces RAM from **6 Node processes (~500+ MB)** to **1 Node process + 5 Prisma engines (~220–320 MB)**, fitting within Render's 512 MB limit with `NODE_OPTIONS="--max-old-space-size=320"`.
4. Point inter-service URLs (`IDENTITY_SERVICE_URL`, etc.) to `http://127.0.0.1:${PORT}/api/<service>` (or internal loopbacks).
5. Run `prisma migrate deploy` sequentially as a build/pre-deploy step rather than concurrently on every container wake.
6. Use external free-tier databases: **Neon** (PostgreSQL), **MongoDB Atlas M0** (MongoDB), and **Upstash Redis** (`rediss://`).

### Option B: Keep Multi-Container `docker-compose.prod.yml` As-Is *(Requires a Free VM, Not Render Free)*
- Deploy `docker-compose.prod.yml` (pointing DB URLs to Neon / Atlas / Upstash, or running DBs on-host) on an **Oracle Cloud Always Free ARM VM** (up to 24 GB RAM), where the 6 separate containers + Nginx run without 512 MB OOM constraints or 15-minute sleep.
