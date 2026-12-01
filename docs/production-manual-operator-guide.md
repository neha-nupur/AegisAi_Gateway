# AegisAI Gateway — Production End-to-End Manual Operator Guide

> **Live Frontend:** https://aegis-ai-gateway-theta.vercel.app/  
> **Live Backend:** https://aegisai-gateway-7bgw.onrender.com/  
> **Companion Documents:**  
> - [Production E2E Test Cases (TC-001–TC-040)](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/docs/production-e2e-test-cases.md)  
> - [Feature Coverage Matrix](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/docs/production-feature-coverage-matrix.md)  
> - [Test Accounts Record Template](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/docs/production-testing-credentials-template.md)  

---

## Before You Start: Open Three Isolated Browser Sessions

Because AegisAI stores session tokens in `sessionStorage` per browser tab/profile, open **three completely separate browser windows/profiles** side by side:

1. **Browser 1 — Organization Owner (`ORGANIZATION_ADMIN`):** Regular Chrome window
2. **Browser 2 — Developer (`DEVELOPER`):** Chrome Incognito window (or separate Chrome Profile / Edge)
3. **Browser 3 — Security Auditor (`SECURITY_AUDITOR`):** Firefox (or a third browser/profile)

> **Render Free Wake-Up Tip:** If the backend has been idle for >15 minutes, the very first request may take 30–50 seconds while Render wakes the container. Open `https://aegisai-gateway-7bgw.onrender.com/health/ready` in a tab first and wait until you see `"status": "UP"` and `"redis": true`.

---

## Phase 1: Initial Setup & Organization Creation (`TC-001`, `TC-002`)

1. **[Browser 1]** Open `https://aegis-ai-gateway-theta.vercel.app/`.
   - Confirm the landing page, custom AegisAI shield+lock favicon, and navigation links (`/pricing`, `/docs`, `/chat`) load cleanly.
2. **[Browser 1]** Click **Get Started** (or go to `/get-started`).
3. Keep the **Create New Organization** tab selected and enter:
   - **Organization Name:** `Aegis Verify Corp` *(Tenant Slug auto-fills as `aegis-verify-corp`)*
   - **Admin Full Name:** `Olivia Owner`
   - **Corporate Email Address:** `owner.verify@aegis-test.example`
   - **Password:** `<choose a synthetic password, 8+ chars>`
4. Click **Create Organization**.
   - **Expected:** Toast says `Organization Created`; Browser 1 automatically logs in and lands on `/overview`.
   - Look at the left sidebar: under **Workspace Tenant**, note your Organization ID in [production-testing-credentials-template.md](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/docs/production-testing-credentials-template.md).
5. **[Browser 1]** Press `F5` on `/overview` to verify SPA refresh works without a 404 or forced logout.

---

## Phase 2: Create & Sign In Team Members (`TC-003` – `TC-005`)

> **How membership works in AegisAI:** Developers and Security Auditors cannot self-register into an existing organization; an `ORGANIZATION_ADMIN` provisions them from **Developers & Team** (`/developers`).

1. **[Browser 1 — Owner]** In the left sidebar under **PLATFORM**, click **Developers & Team** (`/developers`).
2. Click **Onboard Member** and create the **Developer**:
   - **Display Name:** `Devon Developer`
   - **Email:** `dev.verify@aegis-test.example`
   - **Password:** `<choose a synthetic password>`
   - **Role:** `DEVELOPER`
   - Submit and save the credentials.
3. **[Browser 1 — Owner]** Click **Onboard Member** again and create the **Security Auditor**:
   - **Display Name:** `Sam Auditor`
   - **Email:** `auditor.verify@aegis-test.example`
   - **Password:** `<choose a synthetic password>`
   - **Role:** `SECURITY_AUDITOR`
   - Submit and save the credentials.
4. Confirm Browser 1's table now shows all **3** active members (`Olivia Owner`, `Devon Developer`, `Sam Auditor`).
5. **[Browser 2 — Developer]** Open `https://aegis-ai-gateway-theta.vercel.app/login`, sign in with `dev.verify@aegis-test.example`, and click **Authenticate**.
6. **[Browser 3 — Auditor]** Open `https://aegis-ai-gateway-theta.vercel.app/login`, sign in with `auditor.verify@aegis-test.example`, and click **Authenticate**.
   - **Verify:** All 3 browsers show the **exact same** `Workspace Tenant` ID in the sidebar.

---

## Phase 3: Inspect All Three Dashboards (`TC-006` – `TC-008`)

Compare the left sidebar across all 3 windows:
- **Browser 1 (Owner):** Sees **WORKSPACE** (`Overview`, `AI Playground`, `AI Requests`, `Request Traces`), **SECURITY & GOVERNANCE** (`Privacy Scanner`, `Policies`, `Approval Center`, `Security Audit`), and **PLATFORM** (`Model Providers`, `Organization`, `Developers & Team`, `Settings`).
- **Browser 2 (Developer):** Sees **WORKSPACE**, **SECURITY & GOVERNANCE**, and **PLATFORM** (`Model Providers`, `Settings` — **no** `Organization` or `Developers & Team`). Clicking **Security Audit** (`/audit`) is blocked by backend RBAC (`403 Forbidden`).
- **Browser 3 (Auditor):** Sees **WORKSPACE**, **SECURITY & GOVERNANCE** (full read + digest verify access on **Security Audit** `/audit`), and **PLATFORM** (`Model Providers`, `Settings` — **no** `Organization` or `Developers & Team`).

In **Browser 1**, open **Settings** (`/settings`) and confirm all 6 microservices (`Identity Service`, `AI Gateway`, `Privacy Scanner`, `Policy & Approval`, `Model & Provider`, `Security & Audit`) show `ONLINE`.

---

## Phase 4: Organization Administration (`TC-009` – `TC-013`)

Perform all steps in **Browser 1 (Owner)**:

1. **Organization Settings (`/organization`):**
   - Verify Name, Slug, Status (`ACTIVE`), and Member Count (`3`).
   - Click **Edit Organization**, rename to `Aegis Verify Corp (Prod)`, save, and click **Refresh** to confirm persistence.
2. **Member & Role Management (`/developers`):**
   - Test the search box (`Devon`) and Role filter (`DEVELOPER`, `SECURITY_AUDITOR`).
   - Open **Edit Role** on `Devon Developer` to verify role dropdown options, then keep `DEVELOPER`.
3. **Model Providers (`/models`):**
   - **Catalog tab:** Confirm `gemini-3.5-flash-lite` (`gemini`) is `ENABLED`.
   - **Providers tab:** Click **Test Connectivity** on `gemini` to verify live provider configuration.
   - **Telemetry tab:** Confirm usage telemetry loads.
4. **Governance Policies (`/policies`):**
   - Click **Create Policy** → Name: `Baseline Gemini Allow`, Rule Name: `Allow Flash Lite`, Effect: `ALLOW`, Reason: `Approved enterprise model`, Condition Field: `model` *(important: enter `model`, not `modelPreference.model`)*, Operator: `contains`, Value: `gemini-3.5-flash-lite`. Save (`ACTIVE`).
   - Check **Browser 2** and **Browser 3** on `/policies`: both see the policy in read-only mode (no Create/Edit/Toggle buttons).
5. **Privacy Scanner (`/privacy`):**
   - Inspect active categories (`EMAIL`, `PHONE`, `PAN`, `AADHAAR`, `SECRET`, `CREDENTIAL_ASSIGNMENT`, `IP_ADDRESS`).
   - Click **Add Custom Pattern** → Name: `INTERNAL_PROJECT_CODE`, Regex: `AEGIS-PROJ-\d{4}`, Severity: `MEDIUM`, Action: `MASK`, Replacement: `[PROJECT_CODE]`. Save.
   - Test `Tracking AEGIS-PROJ-9042 status` in **Test Input Payload** → **Run Privacy Scan** and confirm output is `Tracking [PROJECT_CODE] status`.

---

## Phase 5: Developer AI Request Workflows (`TC-014` – `TC-024`)

Perform submissions in **Browser 2 (Developer)** on **AI Playground** (`/playground`), and inspect results in **Browser 2 (`/requests`)** and **Browser 3 (`/audit`)**:

| Scenario | What to Select / Enter in Browser 2 | Expected Result |
|---|---|---|
| **1. Normal Prompt (`TC-014`)** | Model `gemini-3.5-flash-lite`, Prompt: `Explain zero-trust AI governance in two short sentences.` | `COMPLETED`; Gemini answers; 2 audit events in Browser 3 `/audit`. |
| **2. Email PII (`TC-015`)** | Prompt: `Reply in one short sentence confirming receipt. My contact email is dev.test@example.com.` | Click **Preview Masking** first → shows `[EMAIL_1]`. Send → `COMPLETED`; `sanitizedPromptSummary` & Gemini reply never contain raw email. |
| **3. Phone PII (`TC-016`)** | Prompt: `Summarize this support note: Customer callback number is +1-415-555-0199.` | `privacyAction: MASK`, `[PHONE_1]` in sanitized prompt, `COMPLETED`. |
| **4. PAN / Aadhaar / IP (`TC-017`)** | Prompt: `Check format only: Synthetic PAN ABCDE1234F, synthetic Aadhaar 2345 6789 0123, server IP 192.168.10.45.` | `PAN`, `AADHAAR`, `IP_ADDRESS` masked to `[PAN_1]`, `[AADHAAR_1]`, `[IP_ADDRESS_1]`. |
| **5. Multi-PII + Custom (`TC-018`)** | Prompt: `Escalate ticket AEGIS-PROJ-9042 for alice.ops@example.com (phone +1-415-555-0142) from host 10.24.8.12.` | All 4 entities cleanly masked without overlapping index corruption. |
| **6. Secret Auto-Block (`TC-019`)** | Prompt: `Debug this config: api_key="sk_test_EXAMPLE_FAKE_KEY_9999999999999999"` | `BLOCKED` immediately (`privacyAction: BLOCK`); Model Provider never called; Browser 3 shows `AI_REQUEST_BLOCKED_PRIVACY`. |
| **7. Policy `DENY` (`TC-020`)** | Browser 1 creates `DENY` policy (`field: model`, `eq`, `gpt-4o`). Browser 2 sends prompt with `gpt-4o`. | `BLOCKED` (`policyDecision: DENY`); Browser 3 shows `AI_REQUEST_BLOCKED_POLICY`. |
| **8. Approval → Approved (`TC-021`)** | Browser 1 creates `REQUIRE_APPROVAL` policy (`field: model`, `eq`, `gemini-3.1-flash-lite`). Browser 2 sends prompt with `gemini-3.1-flash-lite`. | Status `WAITING_FOR_APPROVAL` → Browser 1 approves + auto-resumes in `/approvals` → Browser 2 sees `COMPLETED` answer! |
| **9. Approval → Rejected (`TC-022`)** | Browser 2 sends another `gemini-3.1-flash-lite` prompt (`WAITING_FOR_APPROVAL`). Browser 1 clicks **Reject** in `/approvals`. | Moves to `History` as `REJECTED`; no LLM call runs; Browser 3 sees rejection audit trail. |
| **10. Model Disable (`TC-023`)** | Browser 1 disables `gemini-flash-lite-latest` in `/models`, verify blocked/hidden, then re-enable. | Disabled model cannot execute completions. |
| **11. Invalid Payload (`TC-024`)** | Empty prompt (button disabled) or API call with `messages: []` / `nonexistent-model-999`. | Clean `400 VALIDATION_ERROR` / `502` JSON without crashing server. |

---

## Phase 6: Cross-Role Synchronization (`TC-025` – `TC-027`)

Use all three windows together for a complete governance loop:
1. **[Browser 2 — Developer]** Submit a `gemini-3.1-flash-lite` request in `/playground`. Note `WAITING_FOR_APPROVAL` and copy the `requestId` / `traceId`.
2. **[Browser 3 — Auditor]** Open `/audit`, search by that `traceId`, and verify `AI_REQUEST_WAITING_APPROVAL` is already persisted in MongoDB.
3. **[Browser 1 — Owner]** Open **Approval Center** (`/approvals`), click **Approve** (with **Auto-resume Gateway** checked), and submit.
4. **[Browser 2 — Developer]** Open **AI Requests** (`/requests`), click **Refresh**, open the request, and confirm status is `COMPLETED` with Gemini's response and a 6-stage trace.
5. **[Browser 3 — Auditor]** Refresh `/audit`, open the `AI_REQUEST_COMPLETED` event, and click **Verify Digest** → confirm `Cryptographic Integrity Valid`.

---

## Phase 7: Security & Access-Control Testing (`TC-028` – `TC-032`)

1. **[Browser 2 — Developer]** Open **Security Audit** (`/audit`) → expect `403 Forbidden` / access denied. Confirm **Organization** and **Developers & Team** do not appear in the sidebar, and `Add Custom Pattern` on `/privacy` is rejected (`403`).
2. **[Browser 3 — Auditor]** Confirm **Organization** and **Developers & Team** do not appear, and `/policies` + `/models` are strictly read-only (`403` on any admin API write).
3. **Invalid JWT (`TC-031`):** Test `/api/gateway/v1/ai-requests` with `Authorization: Bearer invalid.token` → expect `401 Unauthorized`.
4. **Logout (`TC-032`):** Click **Sign Out** in Browser 2's User Menu → redirects to `/login` and `/overview` is no longer accessible.

---

## Phase 8: Infrastructure, Resilience & API-Only Features (`TC-033` – `TC-040`)

- **Testable via Browser/UI:**
  - `GET https://aegisai-gateway-7bgw.onrender.com/health/ready` (`TC-033`) → `200 UP` with all 7 checks (`identityDb`, `gatewayDb`, `redis`, `privacyDb`, `policyDb`, `modelDb`, `auditMongo`) `true`.
- **Testable via `curl` / Postman / DevTools (No Frontend UI Exists):**
  - **Redis Rate Limiting (`TC-034`):** Observe `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers on `POST /api/gateway/v1/ai-requests`.
  - **Redis Idempotency (`TC-035`):** Re-send identical payload + `Idempotency-Key` → `202` with same `requestId`; change payload with same key → `409 Conflict`.
  - **Retries / Provider Error Handling (`TC-036`):** Request unconfigured provider (`openai`/`anthropic`) → clean `502`/`503` + `FAILED` record + `AI_REQUEST_FAILED` audit event. *(Note: no circuit breaker class exists in code.)*
  - **Service Accounts (`TC-037`):** `POST /api/identity/v1/service-accounts` (Owner JWT).
  - **GraphQL Gateway (`TC-038`):** `POST /api/gateway/graphql` (Authenticated JWT).
  - **Legacy Employee SOAP/XML (`TC-039`):** `GET /api/identity/v1/legacy-employees/EMP-001`.
  - **XML Content Negotiation (`TC-040`):** `GET /api/model/v1/models` with `Accept: application/xml`.

---

## Phase 9: Final Production Verification Checklist

- [ ] Organization created and renamed cleanly (`TC-001`, `TC-009`)
- [ ] Developer and Security Auditor onboarded and signed in across 3 separate browsers (`TC-003`–`TC-005`)
- [ ] All 6 microservices `ONLINE` in `/settings` and `/health/ready` shows `redis: true` (`TC-006`, `TC-033`)
- [ ] Normal + PII-masked (`EMAIL`, `PHONE`, `PAN`, `AADHAAR`, `IP_ADDRESS`, custom regex) requests complete via Gemini without leaking raw PII (`TC-014`–`TC-018`)
- [ ] Secrets/credentials auto-blocked (`TC-019`)
- [ ] `DENY` and `REQUIRE_APPROVAL` (Approve + Reject) policies work across all 3 browsers (`TC-020`–`TC-022`, `TC-027`)
- [ ] Security Audit ledger + HMAC digest verification works for Auditor and blocks Developer (`TC-025`, `TC-029`)
- [ ] RBAC boundaries (`401`/`403`) and Redis rate limiting/idempotency verified (`TC-028`–`TC-035`)
