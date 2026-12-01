# AegisAI Production Testing — Accounts & Organization Record Template

> **Security Notice:** Use synthetic test accounts only. **Never** store real passwords, API keys, JWT tokens, or database URLs in this file or commit secrets to Git.

---

## Live Environment URLs
- **Frontend (Vercel):** `https://aegis-ai-gateway-theta.vercel.app/`
- **Backend Unified API (Render):** `https://aegisai-gateway-7bgw.onrender.com/`
- **Backend Readiness Probe:** `https://aegisai-gateway-7bgw.onrender.com/health/ready`

---

## Organization Details (Created in Phase 1)

| Field | Value to Record |
|---|---|
| **Organization Name** | `e.g., Aegis Verify Corp` |
| **Tenant Slug** | `e.g., aegis-verify-corp` |
| **Organization ID** (`org_...` / UUID) | `<copy from Sidebar Tenant Chip or /organization>` |
| **Created Timestamp** | `<YYYY-MM-DD HH:MM>` |

---

## Three Browser Sessions (Separate Windows / Profiles)

> Use three completely separate browser profiles or windows (e.g., **Chrome Profile 1**, **Chrome Incognito / Profile 2**, **Edge / Firefox**) so `sessionStorage` tokens never overlap.

| Browser Session | Role | Account Email (Synthetic) | Display Name | User ID | Password Location |
|---|---|---|---|---|---|
| **Browser 1** | `ORGANIZATION_ADMIN` (Owner) | `owner.verify@aegis-test.example` | `Olivia Owner` | `<copy from /developers>` | *Store in your local password manager only* |
| **Browser 2** | `DEVELOPER` | `dev.verify@aegis-test.example` | `Devon Developer` | `<copy from /developers>` | *Store in your local password manager only* |
| **Browser 3** | `SECURITY_AUDITOR` | `auditor.verify@aegis-test.example` | `Sam Auditor` | `<copy from /developers>` | *Store in your local password manager only* |

---

## Sample Request & Trace IDs Recorded During Testing

| Test Scenario | `requestId` (`req_...`) | `traceId` (`trace_...`) | Final Status | Notes |
|---|---|---|---|---|
| Normal AI Request (`TC-014`) | | | | |
| Email PII Masking (`TC-015`) | | | | |
| Phone / PAN / Aadhaar PII (`TC-016`–`TC-018`) | | | | |
| Secret / Credential Block (`TC-019`) | | | | |
| Policy `DENY` Block (`TC-020`) | | | | |
| Policy `REQUIRE_APPROVAL` → Approved (`TC-021`) | | | | |
| Policy `REQUIRE_APPROVAL` → Rejected (`TC-022`) | | | | |
