# AegisAI Production Feature Coverage Matrix

> Maps every implemented feature observed in the AegisAI codebase to its frontend route, primary role(s), backend microservice, API endpoint(s), UI vs API-only status, and test case ID(s).

| # | Feature | Frontend Route / UI | Primary Role(s) | Microservice | Primary API Endpoint(s) | Testable Via | Test Case(s) |
|---|---|---|---|---|---|---|---|
| 1 | Public Landing & 3D Architecture Showcase | `/` | Public | Frontend | Static SPA | UI | `TC-001` |
| 2 | Public Pricing & Docs | `/pricing`, `/docs` | Public | Frontend | Static SPA | UI | `TC-001` |
| 3 | Public Sandbox Chat | `/chat` | Public | Frontend + Gateway | Public demo / sandbox | UI | `TC-001` |
| 4 | Organization & Admin Onboarding | `/get-started` | New Owner | Identity | `POST /api/identity/v1/organizations` | UI | `TC-001` |
| 5 | Enterprise Sign In & Self-Registration | `/login` | All Roles | Identity | `POST /api/identity/v1/auth/login`, `/register` | UI | `TC-002`, `TC-004`, `TC-005` |
| 6 | Token Refresh & Logout | TopNav `UserMenu` | All Roles | Identity | `POST /api/identity/v1/auth/refresh`, `/logout`, `GET /v1/auth/me` | UI | `TC-031`, `TC-032` |
| 7 | Workspace Overview & Telemetry Charts | `/overview` | All Roles | Gateway + Audit + Model | `GET /api/gateway/v1/ai-requests`, `GET /api/audit/v1/events` | UI | `TC-006`, `TC-007`, `TC-008` |
| 8 | Team Member Onboarding (Dev & Auditor) | `/developers` (`Onboard Member`) | `ORGANIZATION_ADMIN` | Identity | `POST /api/identity/v1/users`, `GET /v1/users`, `GET /v1/users/stats` | UI | `TC-003`, `TC-004`, `TC-005` |
| 9 | Member Role Update, Disable & Delete | `/developers` | `ORGANIZATION_ADMIN` | Identity | `PATCH /api/identity/v1/users/:id/role`, `POST .../disable`, `DELETE ...` | UI | `TC-010`, `TC-028` |
| 10 | Organization Metadata & Rename | `/organization` | `ORGANIZATION_ADMIN` | Identity | `GET /api/identity/v1/organizations/:id`, `PATCH .../:id` | UI | `TC-009` |
| 11 | Model Catalog View, Register & Enable/Disable | `/models` (`Catalog` tab) | All (View) / Admin (Mutate) | ModelProvider | `GET /api/model/v1/models`, `POST .../models`, `POST .../enable`, `.../disable` | UI | `TC-011`, `TC-023` |
| 12 | Provider Config, Test & Enable/Disable | `/models` (`Providers` tab) | Admin (Mutate) | ModelProvider | `GET /api/model/v1/providers`, `POST .../providers`, `POST .../test` | UI | `TC-011` |
| 13 | Model Usage Telemetry | `/models` (`Telemetry` tab) | All Roles | ModelProvider | `GET /api/model/v1/usage` | UI | `TC-011` |
| 14 | Governance Policy CRUD & Activate/Deactivate | `/policies` | All (View) / Admin (Mutate) | PolicyApproval | `GET/POST /api/policy/v1/policies`, `PATCH ...`, `POST .../activate`, `.../deactivate` | UI | `TC-012`, `TC-020`, `TC-021` |
| 15 | AI Playground + Preflight Masking Preview | `/playground` | All Roles (Developer/Admin) | Gateway + Privacy + Model | `POST /api/gateway/v1/ai-requests`, `POST /api/privacy/v1/scan` | UI | `TC-014`–`TC-024` |
| 16 | Built-in PII & Secret Detection / Masking | `/privacy` + Pipeline | All (Scan) / Admin+Auditor (Config) | PrivacyScanner | `POST /api/privacy/v1/scan`, `GET /v1/config`, `GET /v1/limitations` | UI | `TC-013`, `TC-015`–`TC-019` |
| 17 | Custom Sensitive Regex Pattern Creation | `/privacy` (`Add Custom Pattern`) | `ORGANIZATION_ADMIN`, `SECURITY_AUDITOR` | PrivacyScanner | `POST /api/privacy/v1/config/custom-patterns` | UI | `TC-013`, `TC-029` |
| 18 | AI Request Explorer & Detail View | `/requests`, `/requests/:id` | All Roles | AIGateway | `GET /api/gateway/v1/ai-requests`, `GET /api/gateway/v1/ai-requests/:id` | UI | `TC-014`–`TC-022` |
| 19 | End-to-End Request Trace Timeline | `/traces`, `/requests/:id` | All Roles | AIGateway + SecurityAudit | `GET /api/gateway/v1/ai-requests/:id/trace` | UI | `TC-014`, `TC-026` |
| 20 | Human-in-the-Loop Approval Center + Resume | `/approvals` | `ORGANIZATION_ADMIN`, `SECURITY_AUDITOR` | PolicyApproval + AIGateway | `GET/POST /api/policy/v1/approvals/:id/decision`, `POST /api/gateway/v1/ai-requests/:id/resume` | UI | `TC-021`, `TC-022`, `TC-027` |
| 21 | Security Audit Ledger & HMAC Digest Verify | `/audit` | `ORGANIZATION_ADMIN`, `SECURITY_AUDITOR` | SecurityAudit | `GET /api/audit/v1/events`, `POST /api/audit/v1/events/:id/verify`, `GET /v1/traces/:traceId` | UI | `TC-025`, `TC-026`, `TC-030` |
| 22 | Cluster Health Probes & Theme Settings | `/settings` | All Roles | All 6 Services | `GET /api/<service>/health/live`, `GET /health/ready` | UI + API | `TC-006`, `TC-033` |
| 23 | Redis Rate Limiting (`X-RateLimit-*` / `429`) | — (HTTP headers/429) | Authenticated Callers | AIGateway + Redis | `POST /api/gateway/v1/ai-requests` | API / DevTools | `TC-034` |
| 24 | Redis Idempotency Replay & Payload Conflict (`409`) | — (`Idempotency-Key` header) | Authenticated Callers | AIGateway + Redis | `POST /api/gateway/v1/ai-requests` | API / Playground | `TC-035` |
| 25 | Exponential Backoff Retries (No Circuit Breaker) | — (Resilience) | System | AIGateway + ModelProvider | Downstream calls & Gemini `429`/`503` | API / Logs | `TC-036` |
| 26 | Service Account Management (API Keys) | **No Frontend UI** | `ORGANIZATION_ADMIN` | Identity | `GET/POST /api/identity/v1/service-accounts` | API Only | `TC-037` |
| 27 | GraphQL Gateway Endpoint | **No Frontend UI** | Authenticated Callers | AIGateway | `POST /api/gateway/graphql` (or `/v1/graphql`) | API Only | `TC-038` |
| 28 | Legacy Employee SOAP/XML Wrapper | **No Frontend UI** | Authenticated / Internal | Identity | `GET /api/identity/v1/legacy-employees/:employeeId` | API Only | `TC-039` |
| 29 | XML Content Negotiation (`Accept: application/xml`) | **No Frontend UI** | Authenticated Callers | All 6 Services | Any `GET` endpoint with `Accept: application/xml` | API Only | `TC-040` |
