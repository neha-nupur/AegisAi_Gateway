# AegisAI Gateway — End-to-End AI Request–Response Verification

> **Date:** 2026-11-30  
> **Runtime Tested:** Unified Single-Process Server (`node server.unified.js`, `PORT=10012`)  
> **Code Modifications:** None (no defects found)  

---

## 1. Documented AI Gateway Request Lifecycle

Inspection of [`AIGateway/src/services/requestPipeline.service.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/AIGateway/src/services/requestPipeline.service.js) and [`AIGateway/src/routes/aiRequest.routes.js`](file:///d:/Neha/IIITV/Sem%203/Web%20Services/AegisAi%20Gateway/Aegis_Ai/AIGateway/src/routes/aiRequest.routes.js):

1. **Submission (`POST /api/gateway/v1/ai-requests`):**
   - Verifies JWT / API key with Identity (`POST /api/identity/v1/sessions/verify`).
   - Enforces Redis idempotency (`Idempotency-Key` header) and rate limiting.
   - Persists initial `AiRequest` record (`status: "ACCEPTED"`) and emits `AI_REQUEST_ACCEPTED` to Security Audit.
   - Runs Privacy Scanner (`MASK` / `ALLOW` / `BLOCK` / `REQUIRE_APPROVAL`) and Policy Approval (`ALLOW` / `DENY` / `REQUIRE_APPROVAL`).
   - Updates `AiRequest` to `PROCESSING`, invokes Model Provider (`POST /api/model/v1/chat/completions`), filters the model output, updates `AiRequest` to `COMPLETED` with `sanitizedPromptSummary` and `sanitizedResult`, and emits `AI_REQUEST_COMPLETED` to Security Audit.
   - Returns **`202 Accepted`** with:
     ```json
     {
       "requestId": "<id>",
       "status": "ACCEPTED",
       "traceId": "<traceId>",
       "createdAt": "<iso8601>",
       "statusUrl": "/v1/ai-requests/<id>"
     }
     ```
2. **Final Response Retrieval (`GET /api/gateway/v1/ai-requests/:requestId`):**
   - Client calls the `statusUrl` under `/api/gateway` (i.e., `GET /api/gateway/v1/ai-requests/:requestId`) to retrieve the completed record (`status: "COMPLETED"`, `modelSelected`, `sanitizedResult` / `response` / `assistantAnswer`, `sanitizedPromptSummary`, `privacyAction`, `policyDecision`, `durationMs`).
3. **Trace & Audit Retrieval:**
   - `GET /api/gateway/v1/ai-requests/:requestId/trace` (full 6-stage pipeline timeline + audit events)
   - `GET /api/audit/v1/traces/:traceId` (persisted MongoDB audit events)

---

## 2. Configured Active Model Identified

Queried `GET /api/model/v1/models` (`200 OK`) against the running unified server:
- **Selected Default Active Model:** `gemini-3.5-flash-lite`
- **Provider:** `gemini` (Google Gemini — configured with live API key, `enabled: true`, `isDefault: true`)

---

## 3. Observed End-to-End Execution

*(All JWTs, API keys, database URLs, and raw PII payloads are redacted.)*

| Step | Endpoint | HTTP Status | Key Observed Result |
|---|---|---|---|
| 1. Auth Registration | `POST /api/identity/v1/auth/register` | `201 Created` | Authenticated test principal created; JWT issued `[REDACTED]` |
| 2. Model Discovery | `GET /api/model/v1/models` | `200 OK` | Confirmed `gemini-3.5-flash-lite` (`provider: "gemini"`, `enabled: true`, `isDefault: true`) |
| 3. Submit AI Request | `POST /api/gateway/v1/ai-requests` | `202 Accepted` | `requestId`: `req_8659ed3e8a9843ce867f89bc`, `traceId`: `trace_523d2c90082d4324a7dc7827b77e61c4`, `statusUrl`: `/v1/ai-requests/req_8659ed3e8a9843ce867f89bc` |
| 4. Retrieve Final AI Response | `GET /api/gateway/v1/ai-requests/req_8659ed3e8a9843ce867f89bc` | `200 OK` | `status`: `"COMPLETED"`, `modelSelected`: `"gemini-3.5-flash-lite"`, `privacyAction`: `"MASK"`, `policyDecision`: `"ALLOW"`, `durationMs`: `1600` |
| 5. Retrieve Gateway Trace | `GET /api/gateway/v1/ai-requests/req_8659ed3e8a9843ce867f89bc/trace` | `200 OK` | All 6 pipeline stages (`identity`, `gateway`, `privacy`, `policy`, `model`, `audit`) marked `"COMPLETED"` |
| 6. Retrieve Audit Events | `GET /api/audit/v1/traces/trace_523d2c90082d4324a7dc7827b77e61c4` | `200 OK` | `2` MongoDB events persisted (`AI_REQUEST_ACCEPTED`, `AI_REQUEST_COMPLETED`) |

---

## 4. Verification of Privacy Masking, Real Provider Call & Audit Logging

- **Privacy Scanner Masking:**
  - The submitted prompt contained a synthetic email address (`[REDACTED_EMAIL]`).
  - `GET /api/gateway/v1/ai-requests/req_8659ed3e8a9843ce867f89bc` recorded `privacyAction: "MASK"` and `sanitizedPromptSummary`:
    `"[user]: Reply in one short sentence confirming you received this message. My test email is [EMAIL_1]."`
  - The real Gemini response (`sanitizedResult`) returned:
    `"I have received your message, [EMAIL_1]."`
  - This confirms the raw email address was masked to `[EMAIL_1]` **before** reaching `ModelProvider` and Google Gemini.
- **Real Provider Execution:**
  - Audit event `evt_0120ad7301bb17a1` (`AI_REQUEST_COMPLETED`) recorded `model: "gemini-3.5-flash-lite"`, `provider: "gemini"`, and `tokens: 32`, with `durationMs: 1600` and `integrityStatus: "HMAC_SHA256_VERIFIED"`.
- **Audit Persistence (MongoDB):**
  - `GET /api/audit/v1/traces/trace_523d2c90082d4324a7dc7827b77e61c4` returned:
    1. `evt_03dc94a7e49ec0eb` — `AI_REQUEST_ACCEPTED` (`INFO`)
    2. `evt_0120ad7301bb17a1` — `AI_REQUEST_COMPLETED` (`INFO`, `model: "gemini-3.5-flash-lite"`, `provider: "gemini"`, `tokens: 32`)
