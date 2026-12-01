# AegisAI Production End-to-End Test Cases (TC-001 to TC-040)

> **Frontend URL:** `https://aegis-ai-gateway-theta.vercel.app/`  
> **Backend URL:** `https://aegisai-gateway-7bgw.onrender.com/`  
> **Browser 1:** Organization Owner (`ORGANIZATION_ADMIN`)  
> **Browser 2:** Developer (`DEVELOPER`)  
> **Browser 3:** Security Auditor (`SECURITY_AUDITOR`)  

---

## Phase 1: Initial Setup & Organization Creation

**Test Case ID:** TC-001  
**Feature:** Public Landing & Organization Creation  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Verify the public landing site loads and an Organization Owner can create an isolated tenant organization and administrator account.  
**Preconditions:** None (fresh Browser 1 window; Render backend awake).  
**Steps:**
1. Open `https://aegis-ai-gateway-theta.vercel.app/`.
2. Confirm the landing page loads without console errors, then click **Get Started** (or navigate to `/get-started`).
3. Keep the **Create New Organization** tab selected.
4. Enter Organization Name: `Aegis Verify Corp` (Tenant Slug auto-fills as `aegis-verify-corp`).
5. Under Initial Organization Administrator, enter Admin Full Name: `Olivia Owner`, Corporate Email Address: `owner.verify@aegis-test.example`, and a strong Password (≥ 8 chars).
6. Click **Create Organization**.
**Expected Result:** Toast shows `Organization Created`; browser auto-logs in and redirects to `/overview`. Sidebar shows `Workspace Tenant` chip and `Organization` + `Developers & Team` under **PLATFORM**.  
**Verify in Developer Dashboard:** N/A (Developer account not created yet).  
**Verify in Auditor Dashboard:** N/A (Auditor account not created yet).  
**Pass Criteria:** Redirected to `/overview` authenticated as `ORGANIZATION_ADMIN` with `Aegis Verify Corp` tenant ID visible.  
**Failure Indicators:** `502`/`504` timeout, blank screen, or error toast on `/get-started`.

---

**Test Case ID:** TC-002  
**Feature:** Owner Session Persistence & Sign-In  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Verify the Organization Owner can refresh `/overview` and sign in via `/login` if needed.  
**Preconditions:** `TC-001` completed.  
**Steps:**
1. On `/overview` in Browser 1, press `F5` (hard refresh) to verify Vercel SPA routing and `sessionStorage` token restoration.
2. Verify `/overview` reloads cleanly without a 404 or redirect to `/login`.
**Expected Result:** Dashboard stays authenticated and reloads metrics.  
**Verify in Developer Dashboard:** N/A.  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Page reloads to `/overview` with user menu showing `Olivia Owner`.  
**Failure Indicators:** Vercel `404: NOT_FOUND` on refresh, or forced logout.

---

## Phase 2: Create & Configure Team Members

**Test Case ID:** TC-003  
**Feature:** Developer Account Onboarding by Admin  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Provision a `DEVELOPER` account inside `Aegis Verify Corp` from the admin UI.  
**Preconditions:** Browser 1 signed in as `Olivia Owner`.  
**Steps:**
1. Click **Developers & Team** (`/developers`) in the left sidebar.
2. Click **Onboard Member**.
3. Enter Display Name: `Devon Developer`, Email: `dev.verify@aegis-test.example`, Password: `<your synthetic password>`, and select Role: `DEVELOPER`.
4. Submit the form and copy/save the credentials shown in the confirmation modal.
**Expected Result:** Success toast `Successfully onboarded Devon Developer`; `Devon Developer` appears in the team table with `DEVELOPER` badge and `ACTIVE` status.  
**Verify in Developer Dashboard:** Ready for `TC-004`.  
**Verify in Auditor Dashboard:** N/A (if Auditor is already logged in, `USER_CREATED` audit event is visible in `/audit`).  
**Pass Criteria:** `Devon Developer` listed under `Aegis Verify Corp` with role `DEVELOPER`.  
**Failure Indicators:** `403`, `409`, or member missing after refresh.

---

**Test Case ID:** TC-004  
**Feature:** Developer Independent Sign-In  
**Browser:** Developer (Browser 2 — separate profile/window)  
**Objective:** Verify the newly created Developer can sign in independently and sees the same tenant ID.  
**Preconditions:** `TC-003` completed.  
**Steps:**
1. Open Browser 2 and go to `https://aegis-ai-gateway-theta.vercel.app/login`.
2. Ensure **Sign In** tab is active.
3. Enter `dev.verify@aegis-test.example` and password from `TC-003`.
4. Click **Authenticate**.
**Expected Result:** Redirects to `/overview`. Sidebar shows `Workspace Tenant` matching Browser 1's tenant ID, and **hides** `Organization` and `Developers & Team`.  
**Verify in Developer Dashboard:** `Devon Developer` sees Workspace + Security & Governance + `Model Providers` + `Settings`.  
**Verify in Auditor Dashboard:** Browser 3 (once signed in) can see `USER_LOGIN` / `LOGIN_SUCCESS` in `/audit`.  
**Pass Criteria:** Authenticated as `DEVELOPER`; admin-only sidebar items hidden.  
**Failure Indicators:** Login rejected or admin-only links visible.

---

**Test Case ID:** TC-005  
**Feature:** Security Auditor Onboarding & Sign-In  
**Browser:** Organization Owner (Browser 1) → Security Auditor (Browser 3)  
**Objective:** Provision a `SECURITY_AUDITOR` account and sign in independently in Browser 3.  
**Preconditions:** `TC-001` completed.  
**Steps:**
1. In Browser 1 (`/developers`), click **Onboard Member**.
2. Enter Display Name: `Sam Auditor`, Email: `auditor.verify@aegis-test.example`, Password: `<your synthetic password>`, Role: `SECURITY_AUDITOR`. Submit.
3. Open Browser 3 (third separate profile/browser) and go to `https://aegis-ai-gateway-theta.vercel.app/login`.
4. Sign in with `auditor.verify@aegis-test.example` and click **Authenticate**.
**Expected Result:** Browser 1 lists `Sam Auditor` (`SECURITY_AUDITOR`); Browser 3 lands on `/overview` with `Sam Auditor` signed in.  
**Verify in Developer Dashboard:** Developer cannot access `/developers` to see team list (sidebar link hidden).  
**Verify in Auditor Dashboard:** Browser 3 can open **Security Audit** (`/audit`) and **Approval Center** (`/approvals`).  
**Pass Criteria:** All 3 distinct accounts signed in simultaneously across 3 browser windows sharing the same `Workspace Tenant` ID.  
**Failure Indicators:** Cross-browser session collision or `403` on `/audit` for Auditor.

---

## Phase 3: Test All Three Dashboards

**Test Case ID:** TC-006  
**Feature:** Overview & Settings Cluster Health Probes  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Verify `/overview` metrics/charts and `/settings` live probes for all 6 microservices.  
**Preconditions:** Browser 1 signed in.  
**Steps:**
1. In Browser 1, inspect `/overview` (greeting, metric cards, daily/weekly/monthly activity area chart, pie chart, cluster status).
2. Click **Settings** (`/settings`) in the sidebar.
3. Click **Re-run Probes** (or observe automatic probes on load).
**Expected Result:** All 6 services (`Identity Service`, `AI Gateway`, `Privacy Scanner`, `Policy & Approval`, `Model & Provider`, `Security & Audit`) report `ONLINE` with latency in ms.  
**Verify in Developer Dashboard:** Browser 2 `/settings` also shows all 6 services `ONLINE`.  
**Verify in Auditor Dashboard:** Browser 3 `/settings` also shows all 6 services `ONLINE`.  
**Pass Criteria:** 6/6 microservices report `ONLINE`.  
**Failure Indicators:** Any service shows `OFFLINE`.

---

**Test Case ID:** TC-007  
**Feature:** Developer Dashboard Navigation & Visibility  
**Browser:** Developer (Browser 2)  
**Objective:** Verify every Developer-accessible page renders cleanly without errors.  
**Preconditions:** Browser 2 signed in as `DEVELOPER`.  
**Steps:**
1. Click through **Overview** (`/overview`), **AI Playground** (`/playground`), **AI Requests** (`/requests`), **Request Traces** (`/traces`), **Privacy Scanner** (`/privacy`), **Policies** (`/policies`), **Approval Center** (`/approvals`), **Model Providers** (`/models`), and **Settings** (`/settings`).
2. Confirm **Organization** and **Developers & Team** are absent from the sidebar.
**Expected Result:** All Workspace and read-only Governance views load cleanly; **Security Audit** (`/audit`) shows an authorization error/access restriction if opened by a Developer.  
**Verify in Developer Dashboard:** Developer sees `AI Playground`, `AI Requests`, `Request Traces`, and read-only `Policies` / `Model Providers`.  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Zero unhandled React crashes; role-appropriate navigation enforced.  
**Failure Indicators:** Blank screen or Developer able to create policies/onboard users.

---

**Test Case ID:** TC-008  
**Feature:** Security Auditor Dashboard & Audit Access  
**Browser:** Security Auditor (Browser 3)  
**Objective:** Verify Auditor-accessible governance and audit pages load and display ledger telemetry.  
**Preconditions:** Browser 3 signed in as `SECURITY_AUDITOR`.  
**Steps:**
1. Open **Security Audit** (`/audit`), **Approval Center** (`/approvals`), **Privacy Scanner** (`/privacy`), **Policies** (`/policies`), and **Request Traces** (`/traces`).
2. Confirm **Security Audit** (`/audit`) loads event rows without a `403` error.
**Expected Result:** Auditor sees the Audit Event Ledger, filters, and `Verify Digest` actions; admin-only `Organization` and `Developers & Team` remain hidden.  
**Verify in Developer Dashboard:** Developer does NOT have access to `/audit` API data (`403`).  
**Verify in Auditor Dashboard:** `/audit` displays organization-scoped security events.  
**Pass Criteria:** `/audit` loads `200 OK` with events for `Aegis Verify Corp`.  
**Failure Indicators:** `403 Forbidden` for `SECURITY_AUDITOR` on `/audit`.

---

## Phase 4: Organization Administration

**Test Case ID:** TC-009  
**Feature:** Organization Metadata & Rename  
**Browser:** Organization Owner (Browser 1)  
**Objective:** View and update organization details on `/organization`.  
**Preconditions:** Browser 1 signed in as `ORGANIZATION_ADMIN`.  
**Steps:**
1. Click **Organization** (`/organization`) in Browser 1.
2. Verify Name (`Aegis Verify Corp`), Slug (`aegis-verify-corp`), Status (`ACTIVE`), and Member Count (`3`).
3. Click **Edit Organization** (edit icon/button), change name to `Aegis Verify Corp (Prod)`, and save.
4. Click **Refresh** to confirm persistence.
**Expected Result:** Toast `Organization Updated`; new name persists after page reload.  
**Verify in Developer Dashboard:** Tenant ID in sidebar remains unchanged.  
**Verify in Auditor Dashboard:** Organization update event or metadata reflects consistently.  
**Pass Criteria:** Updated name persists across reload.  
**Failure Indicators:** Revert to old name or `403`/`500` error.

---

**Test Case ID:** TC-010  
**Feature:** Member Role Management & Disable/Re-verify  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Verify role search/filtering and role edit modal on `/developers`.  
**Preconditions:** `TC-003` and `TC-005` completed.  
**Steps:**
1. Open **Developers & Team** (`/developers`) in Browser 1.
2. Filter by Role `DEVELOPER` and search `Devon`.
3. Click **Edit Role** on `Devon Developer`, observe role options (`DEVELOPER`, `SECURITY_AUDITOR`, `ORGANIZATION_ADMIN`), and keep `DEVELOPER` (or test switching and switching back).
**Expected Result:** Search, role filter, and role update modal work cleanly. *(Do not delete/disable `Devon` or `Sam` until `TC-028` so they remain active for Phases 5–6.)*  
**Verify in Developer Dashboard:** Role remains `DEVELOPER` in `/settings`.  
**Verify in Auditor Dashboard:** Role change (if toggled) is recorded in `/audit`.  
**Pass Criteria:** Filter and role update succeed with `200 OK`.  
**Failure Indicators:** Table fails to filter or role update errors.

---

**Test Case ID:** TC-011  
**Feature:** Model Catalog, Provider Health Test & Usage Telemetry  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Inspect configured models, test the active Gemini provider, and check usage telemetry on `/models`.  
**Preconditions:** Browser 1 signed in as `ORGANIZATION_ADMIN`.  
**Steps:**
1. Click **Model Providers** (`/models`) in Browser 1.
2. On the **Catalog** tab, verify `gemini-3.5-flash-lite` (`gemini`) is `ENABLED` (do not disable it).
3. Switch to the **Providers** tab and click **Test Connectivity** on the `gemini` provider (if shown).
4. Switch to the **Usage Telemetry** tab to view token usage history.
**Expected Result:** Catalog lists active models; `gemini` provider test succeeds; Telemetry tab renders usage table/metrics.  
**Verify in Developer Dashboard:** Browser 2 `/playground` model dropdown lists `gemini-3.5-flash-lite (gemini)`.  
**Verify in Auditor Dashboard:** Provider test or model changes appear in `/audit` if audited.  
**Pass Criteria:** Catalog, Providers, and Telemetry tabs load without errors.  
**Failure Indicators:** Empty catalog or `500` error on `/models`.

---

**Test Case ID:** TC-012  
**Feature:** Governance Policy Creation & Activation Lifecycle  
**Browser:** Organization Owner (Browser 1)  
**Objective:** Create a baseline `ALLOW` policy and verify activate/deactivate controls on `/policies`.  
**Preconditions:** Browser 1 signed in as `ORGANIZATION_ADMIN`.  
**Steps:**
1. Open **Policies** (`/policies`) in Browser 1.
2. Click **Create Policy**.
3. Enter Policy Name: `Baseline Gemini Allow`, Description: `Allow standard Gemini Flash Lite requests`.
4. Set Rule Name: `Allow Flash Lite`, Effect: `ALLOW`, Reason: `Approved enterprise model`, Condition Field: `model` *(important: use `model`, not `modelPreference.model`)*, Operator: `contains`, Value: `gemini-3.5-flash-lite`.
5. Save the policy and verify it shows `ACTIVE` (`v1`).
6. Test viewing details (**Eye** icon), and keep it `ACTIVE`.
**Expected Result:** Policy created and listed as `ACTIVE`.  
**Verify in Developer Dashboard:** Browser 2 `/policies` shows `Baseline Gemini Allow` (read-only; no Create/Edit/Toggle buttons).  
**Verify in Auditor Dashboard:** Browser 3 `/policies` shows `Baseline Gemini Allow`.  
**Pass Criteria:** Policy visible in all 3 browsers; only Browser 1 has admin mutation controls.  
**Failure Indicators:** Policy fails validation or Developer sees Create/Delete buttons.

---

**Test Case ID:** TC-013  
**Feature:** Privacy Scanner Configuration & Custom Pattern  
**Browser:** Organization Owner (Browser 1) or Security Auditor (Browser 3)  
**Objective:** Inspect built-in scanner categories and add a custom regex pattern on `/privacy`.  
**Preconditions:** Browser 1 signed in.  
**Steps:**
1. Open **Privacy Scanner** (`/privacy`) in Browser 1.
2. Inspect the **Engine Specifications** / active configuration card (shows enabled categories: `EMAIL`, `PHONE`, `PAN`, `AADHAAR`, `SECRET`, `CREDENTIAL_ASSIGNMENT`, `IP_ADDRESS`).
3. Click **Add Custom Pattern** (if visible for Admin/Auditor).
4. Enter Name: `INTERNAL_PROJECT_CODE`, Regex: `AEGIS-PROJ-\d{4}`, Severity: `MEDIUM`, Action: `MASK`, Replacement: `[PROJECT_CODE]`. Save.
5. In the **Test Input Payload** box, paste `Tracking AEGIS-PROJ-9042 status` with mode `MASK` and click **Run Privacy Scan**.
**Expected Result:** Scan detects `INTERNAL_PROJECT_CODE` and masks it to `Tracking [PROJECT_CODE] status`.  
**Verify in Developer Dashboard:** Developer `/playground` **Preview Masking** also masks `AEGIS-PROJ-9042` to `[PROJECT_CODE]`.  
**Verify in Auditor Dashboard:** Browser 3 `/privacy` shows the active custom pattern.  
**Pass Criteria:** Custom pattern saved and actively masks matching text.  
**Failure Indicators:** Regex rejected or pattern not applied during scan.

---

## Phase 5: Developer AI Request Workflows

**Test Case ID:** TC-014  
**Feature:** Normal AI Request (No PII)  
**Browser:** Developer (Browser 2)  
**Objective:** Submit a clean prompt and verify end-to-end completion via Gemini.  
**Preconditions:** `gemini-3.5-flash-lite` active; no `DENY` policy blocking it.  
**Steps:**
1. In Browser 2, open **AI Playground** (`/playground`).
2. Select Model `gemini-3.5-flash-lite (gemini)`, Temperature `0.3`.
3. Enter User Prompt: `Explain zero-trust AI governance in two short sentences.`
4. Click **Send Secure Request**.
5. Wait for polling to complete and observe the response card.
**Expected Result:** Request transitions `ACCEPTED` → `COMPLETED`, Privacy Action `ALLOW`, Policy Decision `ALLOW`, and Gemini's generated answer appears. Record `requestId` and `traceId`.  
**Verify in Developer Dashboard:** Appears in `/requests` as `COMPLETED`; clicking **Inspect** opens `/requests/:id` with full response and 6-stage trace.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows `AI_REQUEST_ACCEPTED` and `AI_REQUEST_COMPLETED` for the same `traceId`.  
**Pass Criteria:** `COMPLETED` status with real Gemini answer and 2+ audit events.  
**Failure Indicators:** `FAILED` / `502` or empty response.

---

**Test Case ID:** TC-015  
**Feature:** AI Request with Email Address (PII Masking)  
**Browser:** Developer (Browser 2)  
**Objective:** Verify an email address is masked before reaching the LLM provider.  
**Preconditions:** Browser 2 on `/playground`.  
**Steps:**
1. Enter User Prompt: `Reply in one short sentence confirming receipt. My contact email is dev.test@example.com.`
2. Click **Preview Masking** first, then click **Send Secure Request**.
**Expected Result:** Preview and final request show `EMAIL` detected, `privacyAction: MASK`, sanitized prompt containing `[EMAIL_1]`, and `dev.test@example.com` is NOT echoed unmasked by the model.  
**Verify in Developer Dashboard:** `/requests/:id` shows `sanitizedPromptSummary` with `[EMAIL_1]`, never raw `dev.test@example.com`.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows `AI_REQUEST_COMPLETED` without raw email PII in event details.  
**Pass Criteria:** Email tokenized as `[EMAIL_1]` in stored prompt and provider output.  
**Failure Indicators:** Raw `dev.test@example.com` appears in `sanitizedPromptSummary` or model response.

---

**Test Case ID:** TC-016  
**Feature:** AI Request with Phone Number (PII Masking)  
**Browser:** Developer (Browser 2)  
**Objective:** Verify phone number detection and masking.  
**Preconditions:** Browser 2 on `/playground`.  
**Steps:**
1. Enter User Prompt: `Summarize this support note: Customer callback number is +1-415-555-0199.`
2. Click **Preview Masking**, then **Send Secure Request**.
**Expected Result:** `PHONE` detected, `privacyAction: MASK`, phone number replaced with `[PHONE_1]`, request `COMPLETED`.  
**Verify in Developer Dashboard:** `/requests/:id` shows `[PHONE_1]` in `sanitizedPromptSummary`.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` records completion with trace linked.  
**Pass Criteria:** Phone number masked prior to model dispatch.  
**Failure Indicators:** Raw phone number forwarded to Gemini.

---

**Test Case ID:** TC-017  
**Feature:** AI Request with Other Supported PII (PAN / Aadhaar / IP)  
**Browser:** Developer (Browser 2)  
**Objective:** Verify regional/infrastructure PII detectors (`PAN`, `AADHAAR`, `IP_ADDRESS`).  
**Preconditions:** Browser 2 on `/playground`.  
**Steps:**
1. Enter User Prompt: `Check format only: Synthetic PAN ABCDE1234F, synthetic Aadhaar 2345 6789 0123, server IP 192.168.10.45.`
2. Click **Preview Masking**, then **Send Secure Request**.
**Expected Result:** `PAN`, `AADHAAR`, and `IP_ADDRESS` detected; `privacyAction: MASK`; tokens `[PAN_1]`, `[AADHAAR_1]`, `[IP_ADDRESS_1]` replace raw values.  
**Verify in Developer Dashboard:** `/requests/:id` shows tokenized prompt and `COMPLETED` status.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows the request trace without raw PII.  
**Pass Criteria:** All 3 PII categories masked.  
**Failure Indicators:** Any raw synthetic PAN/Aadhaar/IP left unmasked.

---

**Test Case ID:** TC-018  
**Feature:** AI Request with Multiple Sensitive Fields & Custom Pattern  
**Browser:** Developer (Browser 2)  
**Objective:** Verify multi-entity non-overlapping masking across built-in + custom patterns.  
**Preconditions:** `TC-013` custom pattern active.  
**Steps:**
1. Enter User Prompt: `Escalate ticket AEGIS-PROJ-9042 for alice.ops@example.com (phone +1-415-555-0142) from host 10.24.8.12.`
2. Click **Send Secure Request**.
**Expected Result:** All 4 entities tokenized (`[PROJECT_CODE]`, `[EMAIL_1]`, `[PHONE_1]`, `[IP_ADDRESS_1]`) with no index corruption; request `COMPLETED`.  
**Verify in Developer Dashboard:** `/requests/:id` shows cleanly tokenized prompt.  
**Verify in Auditor Dashboard:** `/audit` logs `AI_REQUEST_COMPLETED` for the `traceId`.  
**Pass Criteria:** All 4 sensitive tokens masked cleanly.  
**Failure Indicators:** Partial/garbled masking or crash.

---

**Test Case ID:** TC-019  
**Feature:** Secret / Credential Assignment Auto-Block  
**Browser:** Developer (Browser 2)  
**Objective:** Verify high-severity secrets (`SECRET` / `CREDENTIAL_ASSIGNMENT`) are hard-blocked (`BLOCK`) and never sent to an LLM.  
**Preconditions:** Browser 2 on `/playground`.  
**Steps:**
1. Enter User Prompt: `Debug this config: api_key="sk_test_EXAMPLE_FAKE_KEY_9999999999999999"` (synthetic string).
2. Click **Preview Masking** (note `Action: BLOCK`), then click **Send Secure Request**.
**Expected Result:** Request is immediately `BLOCKED` by Privacy Scanner (`privacyAction: BLOCK`); Model Provider is **never** called.  
**Verify in Developer Dashboard:** `/requests` lists the request with status `BLOCKED`.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows `AI_REQUEST_BLOCKED_PRIVACY` (`WARN`/`CRITICAL`) and **no** `MODEL_INVOCATION_COMPLETED`.  
**Pass Criteria:** Status `BLOCKED`, zero tokens used on Model Provider.  
**Failure Indicators:** Request reaches `COMPLETED` or forwards secret to Gemini.

---

**Test Case ID:** TC-020  
**Feature:** Security Policy `DENY` Enforcement  
**Browser:** Organization Owner (Browser 1) → Developer (Browser 2)  
**Objective:** Create a `DENY` policy and verify Developer requests matching it are blocked.  
**Preconditions:** Browser 1 on `/policies`.  
**Steps:**
1. In Browser 1 (`/policies`), click **Create Policy**.
2. Name: `Block GPT-4o Usage`, Rule Name: `Deny GPT-4o`, Effect: `DENY`, Reason: `GPT-4o disabled by corporate policy`, Condition Field: `model`, Operator: `eq`, Value: `gpt-4o`. Save (`ACTIVE`).
3. In Browser 2 (`/playground`), select Model `gpt-4o (openai)`, enter `Hello`, and click **Send Secure Request**.
**Expected Result:** Request is `BLOCKED` with policy decision `DENY` and reason `GPT-4o disabled by corporate policy`.  
**Verify in Developer Dashboard:** `/requests` shows `BLOCKED`; `/requests/:id` displays `policyDecision: DENY`.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows `AI_REQUEST_BLOCKED_POLICY`.  
**Pass Criteria:** Blocked before Model Provider invocation.  
**Failure Indicators:** Request bypasses policy and attempts OpenAI call.

---

**Test Case ID:** TC-021  
**Feature:** Approval-Required Request → Approved & Resumed  
**Browser:** Owner (Browser 1) + Developer (Browser 2) + Auditor (Browser 3)  
**Objective:** Trigger `REQUIRE_APPROVAL`, approve + resume it, and verify final `COMPLETED` response.  
**Preconditions:** `Block GPT-4o Usage` deactivated (or use `gemini-3.1-flash-lite`).  
**Steps:**
1. In Browser 1 (`/policies`), create policy `Require Approval for Gemini 3.1`, Effect: `REQUIRE_APPROVAL`, Reason: `High-tier model needs review`, Condition Field: `model`, Operator: `eq`, Value: `gemini-3.1-flash-lite`. Save (`ACTIVE`).
2. In Browser 2 (`/playground`), select `gemini-3.1-flash-lite (gemini)`, enter `Give one tip for secure AI prompts.`, and click **Send Secure Request**.
3. Observe status `WAITING_FOR_APPROVAL` in Browser 2.
4. In Browser 1 (or Browser 3), open **Approval Center** (`/approvals`), locate the `PENDING` item, click **Approve**, keep **Auto-resume Gateway** checked, enter reason `Verified safe request`, and submit.
5. In Browser 2 (`/requests`), click **Refresh** and open the request detail.
**Expected Result:** Request moves from `WAITING_FOR_APPROVAL` → `COMPLETED` with Gemini's response populated.  
**Verify in Developer Dashboard:** Status updates to `COMPLETED` and answer is readable in `/requests/:id`.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` shows `AI_REQUEST_WAITING_APPROVAL` followed by `AI_REQUEST_COMPLETED`.  
**Pass Criteria:** End-to-end human-in-the-loop approval and automatic resume succeed.  
**Failure Indicators:** Request stays stuck in `WAITING_FOR_APPROVAL` or errors on resume.

---

**Test Case ID:** TC-022  
**Feature:** Approval-Required Request → Rejected  
**Browser:** Developer (Browser 2) + Owner (Browser 1) + Auditor (Browser 3)  
**Objective:** Trigger `REQUIRE_APPROVAL`, reject it, and verify the request is permanently blocked.  
**Preconditions:** `Require Approval for Gemini 3.1` policy `ACTIVE`.  
**Steps:**
1. In Browser 2 (`/playground`), select `gemini-3.1-flash-lite`, enter `Draft an unapproved external announcement.`, and click **Send Secure Request** (`WAITING_FOR_APPROVAL`).
2. In Browser 1 (`/approvals`), locate the `PENDING` item, click **Reject**, enter reason `Outside approved scope`, and submit.
3. In Browser 2 (`/requests`), click **Refresh**.
**Expected Result:** Approval status becomes `REJECTED` (moves to History tab); Developer sees request `REJECTED`/`BLOCKED` with no LLM completion.  
**Verify in Developer Dashboard:** No assistant answer generated; status reflects rejection.  
**Verify in Auditor Dashboard:** Browser 3 `/audit` + `/approvals` (`History` tab) record the rejection and reason.  
**Pass Criteria:** Rejected request never invokes Model Provider.  
**Failure Indicators:** Model executes despite rejection.

---

**Test Case ID:** TC-023  
**Feature:** Different Model Preferences & Disabled Model Guard  
**Browser:** Owner (Browser 1) → Developer (Browser 2)  
**Objective:** Verify model routing and behavior when a model is disabled.  
**Preconditions:** Browser 1 on `/models`.  
**Steps:**
1. In Browser 1 (`/models`), temporarily disable `gemini-flash-lite-latest`.
2. In Browser 2 (`/playground`), verify `gemini-flash-lite-latest` is unavailable (or if submitted via API, rejected).
3. Re-enable `gemini-flash-lite-latest` in Browser 1 so catalog stays healthy.
**Expected Result:** Disabled model cannot be used; re-enabling restores availability.  
**Verify in Developer Dashboard:** Only enabled models execute.  
**Verify in Auditor Dashboard:** Model disable/enable events logged if audited.  
**Pass Criteria:** Model catalog toggle controls routing accurately.  
**Failure Indicators:** Disabled model still executes completions.

---

**Test Case ID:** TC-024  
**Feature:** Invalid or Unsupported Request Validation  
**Browser:** Developer (Browser 2)  
**Objective:** Verify gateway schema validation rejects empty/invalid payloads cleanly.  
**Preconditions:** Browser 2 on `/playground` (or browser DevTools console).  
**Steps:**
1. On `/playground`, leave the User Prompt empty and verify **Send Secure Request** is disabled.
2. Via DevTools (`fetch('/api/gateway/v1/ai-requests', ...)` or Postman) with empty `messages: []` or unsupported model `nonexistent-model-999`, observe HTTP response.
**Expected Result:** Empty `messages` returns `400 VALIDATION_ERROR`; unknown model returns `502` / `400` clear error JSON without crashing the server.  
**Verify in Developer Dashboard:** UI displays clear error toast; other requests remain unaffected.  
**Verify in Auditor Dashboard:** Failed request recorded cleanly if accepted past ingress.  
**Pass Criteria:** Clean `4xx`/`5xx` JSON error, zero server crash.  
**Failure Indicators:** Unhandled `500` stack trace or server hang.

---

## Phase 6: Cross-Role Synchronization & Investigation Workflows

**Test Case ID:** TC-025  
**Feature:** Cross-Role Security Investigation & Digest Verification  
**Browser:** Security Auditor (Browser 3)  
**Objective:** Filter audit events, inspect details, and cryptographically verify an event's HMAC/SHA-256 digest.  
**Preconditions:** Requests from Phase 5 completed.  
**Steps:**
1. In Browser 3, open **Security Audit** (`/audit`).
2. Filter by Severity `WARN` (or search by `req_...` / `trace_...` from `TC-019`).
3. Click an event row to open its detail modal, then click **Verify Digest**.
**Expected Result:** Toast `Cryptographic Integrity Valid` (`Digest matches HMAC/SHA-256 ledger record`).  
**Verify in Developer Dashboard:** Developer sees request status in `/requests`, but cannot tamper with or query `/audit` directly.  
**Verify in Auditor Dashboard:** Green verified badge appears on the event.  
**Pass Criteria:** `valid: true` returned from `POST /api/audit/v1/events/:id/verify`.  
**Failure Indicators:** Digest mismatch or `500` error.

---

**Test Case ID:** TC-026  
**Feature:** Cross-Role Request Trace Reconstruction  
**Browser:** Developer (Browser 2) + Security Auditor (Browser 3)  
**Objective:** Compare Developer's `/traces` timeline against Auditor's `/audit` event ledger for the same `traceId`.  
**Preconditions:** `TC-015` completed; copy its `traceId`.  
**Steps:**
1. In Browser 2, open **Request Traces** (`/traces`), search/select the `TC-015` request, and inspect the 6 pipeline stages.
2. In Browser 3 (`/audit`), paste the exact `traceId` into `Search Request or Trace ID...`.
**Expected Result:** Both views show matching stages (`AI_REQUEST_ACCEPTED` → `AI_REQUEST_COMPLETED`) and `model: gemini-3.5-flash-lite` with zero raw PII.  
**Verify in Developer Dashboard:** 6 stages shown as `COMPLETED`.  
**Verify in Auditor Dashboard:** Matching MongoDB audit events returned.  
**Pass Criteria:** `traceId` correlates 1:1 across PostgreSQL (`aegis_gateway`) and MongoDB (`aegis_audit`).  
**Failure Indicators:** Missing trace events or mismatched `traceId`.

---

**Test Case ID:** TC-027  
**Feature:** Cross-Role Policy Update → Developer Hit → Admin Approve → Auditor Verify  
**Browser:** All 3 Browsers  
**Objective:** Execute full 3-browser governance loop end-to-end.  
**Preconditions:** Policies from `TC-021` active (or create a fresh `REQUIRE_APPROVAL` policy).  
**Steps:**
1. Browser 2 submits request matching `REQUIRE_APPROVAL`.
2. Browser 3 observes `AI_REQUEST_WAITING_APPROVAL` in `/audit`.
3. Browser 1 approves & auto-resumes in `/approvals`.
4. Browser 2 refreshes `/requests` and sees `COMPLETED` answer.
5. Browser 3 refreshes `/audit` and verifies `AI_REQUEST_COMPLETED` + `Verify Digest`.
**Expected Result:** Seamless synchronization across all 3 browser sessions.  
**Verify in Developer Dashboard:** Final AI response visible.  
**Verify in Auditor Dashboard:** Complete audit chain verified.  
**Pass Criteria:** Every role sees accurate real-time state.  
**Failure Indicators:** Stale state or broken resume step.

---

## Phase 7: Security & Access-Control Testing

**Test Case ID:** TC-028  
**Feature:** Developer Attempting Admin Actions (`403 Forbidden`)  
**Browser:** Developer (Browser 2)  
**Objective:** Confirm a `DEVELOPER` cannot create policies, onboard users, or modify models/providers.  
**Preconditions:** Browser 2 signed in as `DEVELOPER`.  
**Steps:**
1. In Browser 2, manually navigate to `/developers` and `/organization` in the address bar (or test `POST /api/identity/v1/users`, `POST /api/policy/v1/policies`, `POST /api/model/v1/models` with Developer's Bearer token).
2. Confirm UI hides admin mutation buttons on `/policies` and `/models`, and backend API returns `403 Forbidden` if called directly.
**Expected Result:** All admin write endpoints reject the Developer token with `403`.  
**Verify in Developer Dashboard:** No Create/Edit/Delete controls rendered.  
**Verify in Auditor Dashboard:** Unauthorized attempts (if logged) appear cleanly.  
**Pass Criteria:** `403 Forbidden` on every admin mutation endpoint.  
**Failure Indicators:** `200`/`201` returned to a `DEVELOPER`.

---

**Test Case ID:** TC-029  
**Feature:** Developer Attempting Auditor-Only Actions (`403 Forbidden`)  
**Browser:** Developer (Browser 2)  
**Objective:** Confirm a `DEVELOPER` cannot read `/api/audit/v1/events` or configure `/api/privacy/v1/config`.  
**Preconditions:** Browser 2 signed in as `DEVELOPER`.  
**Steps:**
1. In Browser 2, click **Security Audit** (`/audit`) in the sidebar.
2. Observe the UI error/restricted state (`403 Forbidden` from `GET /api/audit/v1/events`).
3. On `/privacy`, confirm `Add Custom Pattern` is restricted/rejected (`403`) for `DEVELOPER`.
**Expected Result:** Security Audit ledger and Privacy config mutations are blocked for `DEVELOPER`.  
**Verify in Developer Dashboard:** Access denied message shown cleanly.  
**Verify in Auditor Dashboard:** Browser 3 (`SECURITY_AUDITOR`) still accesses `/audit` normally.  
**Pass Criteria:** `403 Forbidden` enforced by backend RBAC.  
**Failure Indicators:** Developer can read org-wide audit ledger or alter regex rules.

---

**Test Case ID:** TC-030  
**Feature:** Security Auditor Attempting Admin-Only Actions (`403 Forbidden`)  
**Browser:** Security Auditor (Browser 3)  
**Objective:** Confirm `SECURITY_AUDITOR` cannot onboard users, rename org, create policies, or toggle models.  
**Preconditions:** Browser 3 signed in as `SECURITY_AUDITOR`.  
**Steps:**
1. Confirm `Organization` and `Developers & Team` are hidden in Browser 3's sidebar.
2. Confirm `/policies` and `/models` show read-only views without Create/Toggle buttons for Auditor, and direct API `POST` calls with Auditor's token return `403`.
**Expected Result:** `403 Forbidden` on all admin-only mutations.  
**Verify in Developer Dashboard:** N/A.  
**Verify in Auditor Dashboard:** Read-only governance & full audit access preserved.  
**Pass Criteria:** Least-privilege separation between `SECURITY_AUDITOR` and `ORGANIZATION_ADMIN` verified.  
**Failure Indicators:** Auditor able to create policies or users.

---

**Test Case ID:** TC-031  
**Feature:** Invalid / Tampered Authentication Token Rejection (`401`)  
**Browser:** Developer (Browser 2 — DevTools / API client)  
**Objective:** Confirm unauthenticated or tampered JWTs are rejected with `401 Unauthorized`.  
**Preconditions:** None.  
**Steps:**
1. Run `fetch('https://aegisai-gateway-7bgw.onrender.com/api/gateway/v1/ai-requests', { headers: { Authorization: 'Bearer invalid.jwt.token' } })` in DevTools or `curl`.
2. Also test calling `/api/identity/v1/auth/me` with no `Authorization` header.
**Expected Result:** Both return `401 Unauthorized`.  
**Verify in Developer Dashboard:** Real session in Browser 2 unaffected.  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** `401` returned immediately.  
**Failure Indicators:** `200` or `500` returned.

---

**Test Case ID:** TC-032  
**Feature:** Logout & Refresh Token Revocation  
**Browser:** Developer (Browser 2 — at end of testing, or re-login after)  
**Objective:** Verify logging out clears tokens and revokes the refresh session.  
**Preconditions:** Browser 2 signed in.  
**Steps:**
1. Click the User Menu in the top-right corner and click **Sign Out** / **Logout**.
2. Confirm redirect to `/login`.
3. Try navigating back to `/overview`.
**Expected Result:** Redirects back to `/login`; `sessionStorage` tokens cleared; revoked refresh token cannot mint new access tokens.  
**Verify in Developer Dashboard:** Session terminated cleanly.  
**Verify in Auditor Dashboard:** `USER_LOGOUT` (if logged) recorded.  
**Pass Criteria:** Protected routes inaccessible after logout until signing in again.  
**Failure Indicators:** `/overview` remains accessible after logout.

---

## Phase 8: Infrastructure & Resilience Testing

**Test Case ID:** TC-033  
**Feature:** Unified Readiness & Liveness Probes (`Redis`, `5× Postgres`, `MongoDB`)  
**Browser / API:** Browser tab or `curl`  
**Objective:** Verify all 7 backend datastore checks report healthy in production.  
**Preconditions:** Backend deployed on Render.  
**Steps:**
1. Open `https://aegisai-gateway-7bgw.onrender.com/health/live` in a browser.
2. Open `https://aegisai-gateway-7bgw.onrender.com/health/ready` in a browser.
**Expected Result:** `/health/live` returns `200` (`mode: "unified-single-process"`); `/health/ready` returns `200` (`status: "UP"`) with `identityDb`, `gatewayDb`, `redis`, `privacyDb`, `policyDb`, `modelDb`, and `auditMongo` all `true`.  
**Verify in Developer Dashboard:** `/settings` shows all 6 services `ONLINE`.  
**Verify in Auditor Dashboard:** `/settings` shows all 6 services `ONLINE`.  
**Pass Criteria:** `redis: true` and all 7 checks `true`.  
**Failure Indicators:** `503 DEGRADED` or `redis: false`.

---

**Test Case ID:** TC-034  
**Feature:** Redis-Backed Rate Limiting (`X-RateLimit-*` Headers)  
**Browser / API:** API (`curl` or DevTools `fetch` using Developer token)  
**Objective:** Verify Upstash Redis rate-limit headers are returned on `POST /api/gateway/v1/ai-requests` (and `429` if limit exceeded).  
**Preconditions:** Valid Developer JWT.  
**Steps:**
1. Send a `POST https://aegisai-gateway-7bgw.onrender.com/api/gateway/v1/ai-requests` request with a unique `Idempotency-Key` and inspect response headers.
2. Send a second request with a new `Idempotency-Key` and confirm `X-RateLimit-Remaining` decrements by `1`.
**Expected Result:** `X-RateLimit-Limit` (default `100`), `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers present and decrementing via Upstash Redis under `aegisai:microservices:`.  
**Verify in Developer Dashboard:** Normal requests succeed cleanly.  
**Verify in Auditor Dashboard:** N/A (unless `429` triggered).  
**Pass Criteria:** Rate-limit headers present and decrement consistently across requests.  
**Failure Indicators:** Missing rate-limit headers or counter stuck at `99` every request.

---

**Test Case ID:** TC-035  
**Feature:** Redis Idempotency Replay (`202`) & Payload Conflict (`409`)  
**Browser / API:** API (`curl` or DevTools `fetch`)  
**Objective:** Verify duplicate `Idempotency-Key` replays cached response without re-running LLM, and reusing key with a different prompt returns `409 Conflict`.  
**Preconditions:** Valid Developer JWT.  
**Steps:**
1. Send `POST /api/gateway/v1/ai-requests` with header `Idempotency-Key: test-idem-001` and body `{"messages":[{"role":"user","content":"Say ok"}]}`. Note `requestId`.
2. Re-send the **exact same** request with `Idempotency-Key: test-idem-001`.
3. Send a **different** prompt `{"messages":[{"role":"user","content":"Different prompt"}]}` with the **same** `Idempotency-Key: test-idem-001`.
**Expected Result:** Step 2 returns `202` with the **identical** `requestId` (no duplicate DB/LLM execution); Step 3 returns `409 Conflict` (`Idempotency key reused with a different request payload`).  
**Verify in Developer Dashboard:** `/requests` shows only ONE `requestId` for `test-idem-001`.  
**Verify in Auditor Dashboard:** No duplicate LLM invocation events for the replay.  
**Pass Criteria:** Identical `requestId` on replay + `409` on payload mismatch.  
**Failure Indicators:** Two separate `requestId`s created or `202` returned on mismatched payload.

---

**Test Case ID:** TC-036  
**Feature:** Retry Handling & Provider Error Resilience (No Circuit Breaker)  
**Browser / API:** Render Logs + `/models`  
**Objective:** Verify transient downstream retries and clean error handling without crashing the unified process. *(Note: Circuit breaker is not implemented in code; resilience uses exponential backoff retries on `PrivacyScanner`, `PolicyApproval`, and Gemini `429`/`503`.)*  
**Preconditions:** Render log stream open.  
**Steps:**
1. Submit a request specifying an unconfigured/missing provider key (e.g., `gpt-4o-mini` if `OPENAI_API_KEY` is unset, after deactivating `Block GPT-4o Usage` or testing `anthropic`).
2. Observe the Gateway response and Render logs.
**Expected Result:** Clean `502`/`503` JSON error (`ServiceUnavailableError` / `BadGatewayError`), request marked `FAILED` in `/requests`, and unified server stays `UP`.  
**Verify in Developer Dashboard:** `/requests` shows `FAILED` with safe error message (no API key leaked).  
**Verify in Auditor Dashboard:** `/audit` logs `AI_REQUEST_FAILED`.  
**Pass Criteria:** Graceful error + audit log, zero process crash.  
**Failure Indicators:** Process crash or secret leaked in error message.

---

**Test Case ID:** TC-037  
**Feature:** Service Account Management (API-Only — No Frontend UI)  
**Browser / API:** API (`curl` with Owner JWT)  
**Objective:** Verify `ORGANIZATION_ADMIN` can create and list Service Accounts via Identity REST API.  
**Preconditions:** Owner JWT from Browser 1.  
**Steps:**
1. `POST https://aegisai-gateway-7bgw.onrender.com/api/identity/v1/service-accounts` with `{"name":"ci-pipeline-agent","permissions":["ai:invoke"]}` and Owner `Authorization: Bearer ...`.
2. `GET https://aegisai-gateway-7bgw.onrender.com/api/identity/v1/service-accounts`.
**Expected Result:** `201 Created` returning `keyPrefix` and one-time API secret; `200 OK` on list.  
**Verify in Developer Dashboard:** N/A (no UI exists for Service Accounts).  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Service account created and listed via API.  
**Failure Indicators:** `500` error.

---

**Test Case ID:** TC-038  
**Feature:** GraphQL Gateway Endpoint (API-Only — No Frontend UI)  
**Browser / API:** API (`curl` with Developer/Owner JWT)  
**Objective:** Verify `POST /api/gateway/graphql` executes authenticated GraphQL queries with depth limiting.  
**Preconditions:** Valid JWT.  
**Steps:**
1. Send `POST https://aegisai-gateway-7bgw.onrender.com/api/gateway/graphql` with `{"query":"{ aiRequests(limit: 5) { items { id status modelSelected } } }"}` (or introspection `{ __schema { queryType { name } } }`).
**Expected Result:** `200 OK` JSON GraphQL response.  
**Verify in Developer Dashboard:** N/A (API-only).  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Valid GraphQL JSON returned; unauthenticated request returns `401`.  
**Failure Indicators:** `404` or `500`.

---

**Test Case ID:** TC-039  
**Feature:** Legacy Employee SOAP/XML Endpoint (API-Only — No Frontend UI)  
**Browser / API:** API (`curl`)  
**Objective:** Verify Identity's SOAP 1.1 legacy employee wrapper endpoint behavior.  
**Preconditions:** None.  
**Steps:**
1. Send `GET https://aegisai-gateway-7bgw.onrender.com/api/identity/v1/legacy-employees/EMP-001`.
**Expected Result:** Returns employee lookup response (or clean `503`/`502` if external SOAP mock/host is not configured in production, without crashing Identity).  
**Verify in Developer Dashboard:** N/A (API-only).  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Clean structured JSON/XML response, no crash.  
**Failure Indicators:** Unhandled exception crashing `server.unified.js`.

---

**Test Case ID:** TC-040  
**Feature:** XML Content Negotiation (`Accept: application/xml`) (API-Only)  
**Browser / API:** API (`curl`)  
**Objective:** Verify GET endpoints support `Accept: application/xml` content negotiation.  
**Preconditions:** Valid JWT.  
**Steps:**
1. Send `GET https://aegisai-gateway-7bgw.onrender.com/api/model/v1/models` with header `Accept: application/xml` and `Authorization: Bearer <token>`.
**Expected Result:** `200 OK` with `Content-Type: application/xml` XML payload.  
**Verify in Developer Dashboard:** N/A (API-only).  
**Verify in Auditor Dashboard:** N/A.  
**Pass Criteria:** Valid XML document returned.  
**Failure Indicators:** Ignores `Accept` header or throws `500`.
