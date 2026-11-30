# AegisAI Gateway — Enterprise AI Security & Governance Gateway

**AegisAI Gateway** is an enterprise-grade AI security, governance, and compliance gateway that intercepts, sanitizes, evaluates, controls, and audits AI inference requests across distributed multi-tenant environments.

Repository: https://github.com/neha-nupur/AegisAi_Gateway.git

---

## Architecture Overview

AegisAI Gateway is structured into **six backend microservices** and a modern **React/Vite frontend**:

| Service | Port | Database | Primary Responsibility |
| :--- | :--- | :--- | :--- |
| **Identity Service** | `3000` | PostgreSQL (`aegis_identity`) | Tenant isolation, Argon2id auth, JWT verification, RBAC, organization & developer onboarding. |
| **AI Gateway** | `3001` | PostgreSQL (`aegis_gateway`), Redis | Inbound request orchestration, idempotency locking, rate-limiting, pipeline lifecycle, and normalized response delivery. |
| **Privacy Scanner** | `3002` | PostgreSQL (`aegis_privacy`) | Pre-flight PII/PHI/secret detection, tokenized masking, synthetic sanitization, and output privacy validation. |
| **Policy Approval** | `3003` | PostgreSQL (`aegis_policy`) | Real-time policy evaluation (`ALLOW`, `DENY`, `REQUIRE_APPROVAL`), human oversight escalation, and budget governance. |
| **Model Provider** | `3004` | PostgreSQL (`aegis_model`) | Upstream provider adapters (OpenAI, Anthropic, Ollama, deterministic mock), credential encryption, and telemetry. |
| **Security Audit** | `3005` | MongoDB (`aegis_audit`) | Distributed trace collection, tamper-evident HMAC signing, and cryptographic audit log verification. |
| **Frontend Web App** | `5173` | Browser / React Router / TanStack Query | Public landing page, onboarding portal, interactive architecture explorer, dashboard, and management tools. |

---

## Key Features & Completed Objectives

### 1. Normalized AI Gateway Response Contract
- AI Gateway cleanly separates sanitized prompts from actual model completions.
- Canonical contract field `assistantAnswer` delivers the extracted assistant text from upstream LLM providers (e.g. `choices[0].message.content`) or deterministic mock providers.
- Sanitized input prompt summary is preserved in `sanitizedPromptSummary`.
- Backward-compatible aliases (`sanitizedResult`, `result`, `response`) remain synchronized.
- UI explicitly distinguishes deterministic mock completions from live upstream provider inferences.

### 2. Multi-Tenant Organization Creation & Management
- Self-service organization registration (`POST /api/identity/v1/organizations`) atomically bootstraps tenant records and initial administrators with `ORGANIZATION_ADMIN` permissions.
- Authorized administrators can view tenant metadata, monitor member headcounts, and update organization details (`PATCH /api/identity/v1/organizations/:id`).
- Strict tenant isolation guarantees that callers cannot access or modify resources belonging to another organization.

### 3. Developer Onboarding & Role-Based Access Control (RBAC)
- Organization Administrators can provision developers directly (`POST /api/identity/v1/users`) with role scoping (`DEVELOPER`, `SECURITY_AUDITOR`, `ORGANIZATION_ADMIN`).
- Developers receive immediate credentials and are strictly restricted:
  - Can submit inference requests and view their own traces.
  - Forbidden from managing organization metadata (returns `403 Forbidden`).
  - Forbidden from inviting or removing team members (returns `403 Forbidden`).
  - Forbidden from viewing requests belonging to other users or tenants.
- Member removal and account deactivation supported via `DELETE /api/identity/v1/users/:id`.

### 4. Public Landing Page & Technical Documentation
- Public routes mounted before authentication:
  - `/` — Interactive home page featuring 6-microservice architecture inspector, interactive request lifecycle simulation (PII masking demo), zero-trust security breakdown, and feature cards.
  - `/get-started` — Onboarding hub supporting new organization creation and instructions for joining existing tenants.
  - `/docs` — Comprehensive technical architecture guide, service port registry, and copyable cURL integration snippets.
  - `/login` — Secure authentication portal with pre-configured development role quick-fills.
- Protected routes remain guarded under `DashboardLayout` (`/overview`, `/playground`, `/requests`, `/policies`, `/approvals`, `/models`, `/audit`, `/organization`, `/developers`, `/settings`).

---

## Step-by-Step Local Setup & Execution Guide (VS Code Terminal)

Follow these steps sequentially in the **VS Code PowerShell terminal** to launch the complete platform from scratch.

### Step 0: Prerequisites Check
Ensure Node.js (>= 20.x), npm, and Docker Desktop are installed and running:
```powershell
node --version
npm --version
docker --version
docker compose version
```
> **Note**: Ensure **Docker Desktop** is open and in a running state before running database commands.

---

### Step 1: Environment Configuration
Make sure the root `.env` file is present. If setting up for the first time:
```powershell
Copy-Item .env.example .env
```
Open `.env` in VS Code and confirm:
- `GEMINI_API_KEY`: Set your Google Gemini API key here for live inference.
- `DEFAULT_PROVIDER`: Defaults to `gemini`.
- `GEMINI_MODEL`: Defaults to `gemini-3.5-flash-lite`.

---

### Step 2: Start Required Databases (Docker)
Start PostgreSQL 16, Redis 7, and MongoDB 7.0 in detached mode:
```powershell
docker compose -f docker-compose.infra.yml up -d
```
Verify all 3 containers are healthy and running:
```powershell
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```
Initialize/ensure all 5 microservice database users and passwords exist in PostgreSQL:
```powershell
Get-Content scripts/init-databases.sql -Raw | docker exec -i aegisai-postgres psql -U postgres
```
You should see:
- `aegisai-postgres` on `0.0.0.0:5432`
- `aegisai-redis` on `0.0.0.0:6379`
- `aegisai-mongo` on `0.0.0.0:27017`

---

### Step 3: Install All Project Dependencies
Install dependencies across the root project, all 6 microservices, and the frontend:
```powershell
# Root dependencies
npm install

# Microservices and Frontend dependencies
npm --prefix Identity install
npm --prefix AIGateway install
npm --prefix PrivacyScanner install
npm --prefix PolicyApproval install
npm --prefix ModelProvider install
npm --prefix SecurityAudit install
npm --prefix frontend install
```

---

### Step 4: Synchronize Database Schemas & Generate Prisma Clients
Sync the Prisma database models to PostgreSQL across all microservices using the project's pinned Prisma CLI:

```powershell
# 1-Command Shortcut (runs db:push across all 5 services using their local Prisma):
npm run db:push
```

Or run each service individually:
```powershell
npm --prefix Identity run db:push
npm --prefix AIGateway run db:push
npm --prefix PrivacyScanner run db:push
npm --prefix PolicyApproval run db:push
npm --prefix ModelProvider run db:push
```

---

### Step 5: Build Identity Service
Compile the Identity service TypeScript code to `dist/`:
```powershell
npm --prefix Identity run build
```

---

### Step 6: Seed Development Accounts & Model Catalog
Seed the PostgreSQL databases with the initial test accounts (Admin & Developer) and Google Gemini model configurations:
```powershell
npm run seed:dev
```
This runs:
1. `Identity/src/scripts/seedDev.ts` — Creates enterprise tenant & test users.
2. `ModelProvider/src/scripts/seedModels.js` — Registers `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, and provider configurations.

---

### Step 7: Launch the Platform

You can start the entire platform using either of the two options below:

#### Option A: Unified Root Launcher (Single VS Code Terminal)
Launch all 6 microservices and the frontend concurrently in one terminal with color-coded log prefixes:
```powershell
npm run start
```

#### Option B: Individual VS Code Terminals (Split Terminals)
If you prefer debugging or viewing logs separately, open 7 terminal tabs in VS Code and run:

| Terminal Tab | Command | Description |
| :--- | :--- | :--- |
| **Tab 1: Identity** | `npm --prefix Identity run start` | Auth, JWT, RBAC (`:3000`) |
| **Tab 2: Gateway** | `npm --prefix AIGateway run start` | AI Gateway pipeline (`:3001`) |
| **Tab 3: Privacy** | `npm --prefix PrivacyScanner run start` | PII Scanner & Masker (`:3002`) |
| **Tab 4: Policy** | `npm --prefix PolicyApproval run start` | Governance & Policies (`:3003`) |
| **Tab 5: Model** | `npm --prefix ModelProvider run start` | Gemini / LLM Provider (`:3004`) |
| **Tab 6: Audit** | `npm --prefix SecurityAudit run start` | Security Audit & Traces (`:3005`) |
| **Tab 7: Frontend** | `npm --prefix frontend run dev` | React/Vite UI (`:5173`) |

---

### Step 8: Verify Live Services & Health Checks

Once launched, verify each service endpoint in your browser or via PowerShell:

| Service | Port | Health Check URL | Expected Status |
| :--- | :--- | :--- | :--- |
| **Identity Service** | `3000` | [http://localhost:3000/health](http://localhost:3000/health) | `{"status":"healthy"}` |
| **AI Gateway** | `3001` | [http://localhost:3001/health](http://localhost:3001/health) | `{"status":"healthy"}` |
| **Privacy Scanner** | `3002` | [http://localhost:3002/health](http://localhost:3002/health) | `{"status":"healthy"}` |
| **Policy Approval** | `3003` | [http://localhost:3003/health](http://localhost:3003/health) | `{"status":"healthy"}` |
| **Model Provider** | `3004` | [http://localhost:3004/health](http://localhost:3004/health) | `{"status":"healthy"}` |
| **Security Audit** | `3005` | [http://localhost:3005/health](http://localhost:3005/health) | `{"status":"healthy"}` |
| **Frontend UI** | `5173` | [http://localhost:5173](http://localhost:5173) | Web Dashboard |

Quick PowerShell health check command:
```powershell
3000, 3001, 3002, 3003, 3004, 3005 | ForEach-Object {
    try {
        $res = Invoke-RestMethod -Uri "http://localhost:$_/health" -TimeoutSec 2
        Write-Host "Port $_ : Healthy ($($res.status))" -ForegroundColor Green
    } catch {
        Write-Host "Port $_ : Not responding ($($_.Exception.Message))" -ForegroundColor Red
    }
}
```

---

### Step 9: Login & Test Inferences

1. Open your browser to **`http://localhost:5173/login`**.
2. Sign in with the seeded development accounts (configured via `DEV_SEED_ADMIN_PASSWORD` / `DEV_SEED_DEV_PASSWORD` in `Identity/src/scripts/seedDev.ts` — change all seed passwords in shared or production environments):
   - **Admin (Alpha)**:
     - Email: `admin@enterprise.internal`
     - Password: `[your-seed-admin-password]`
   - **Developer (Alpha)**:
     - Email: `developer@enterprise.internal`
     - Password: `[your-seed-dev-password]`
3. Click **Authenticate**.
4. Navigate to **AI Playground**:
   - The model dropdown will have **`gemini-3.5-flash-lite (gemini)`** pre-selected.
   - Enter a test prompt containing sensitive info (e.g. `tell me about user test@example.com and write a python function`).
   - Click **Preview Masking** to see the Privacy Scanner in action.
   - Click **Execute Request** to run live end-to-end inference through Gemini and view the generated answer, token metrics, and audit trace.

---

### Common Troubleshooting

#### 1. Port Already in Use (e.g., `EADDRINUSE: :::3004`)
If a previous service process did not close cleanly:
```powershell
# Find process using the port (e.g. 3004)
Get-NetTCPConnection -LocalPort 3004 -ErrorAction SilentlyContinue | Select-Object OwningProcess

# Kill process by PID
Stop-Process -Id <PID> -Force
```

#### 2. Outbound Access to Provider Host Not Allowlisted
If you see `Outbound access to provider host 'generativelanguage.googleapis.com' is not allowlisted`:
- Ensure `ModelProvider/.env` or root `.env` contains:
  ```env
  ALLOWED_PROVIDER_HOSTS=generativelanguage.googleapis.com,api.openai.com,api.anthropic.com,localhost,127.0.0.1
  ```
- Restart the `ModelProvider` service.

#### 3. Database Connection Issues
If services cannot connect to PostgreSQL or Redis:
```powershell
# Restart the database containers
docker restart aegisai-postgres aegisai-redis aegisai-mongo
```

---

## Verification & Automated Test Suites

### Unit & Integration Suites
```bash
# Frontend typecheck & Vitest suite (37 tests)
npm --prefix frontend test -- --run

# Identity Service Jest suite (70 tests)
npm run test:identity

# AI Gateway Jest suite (45 tests)
npm run test:gateway

# Privacy Scanner Jest suite
npm run test:privacy

# Policy Approval Jest suite
npm run test:policy

# Model Provider Jest suite
npm run test:model

# Security Audit Jest suite
npm run test:audit
```

### Full-System End-to-End Suites
```bash
# Full request lifecycle (Identity -> Gateway -> Privacy -> Policy -> Model -> Audit)
npm run test:e2e

# Multi-database persistence & restart survival
npm run test:persistence
```

### Production Build
```bash
npm --prefix frontend run build
```
Builds production assets using Vite and validates TypeScript with zero errors.
