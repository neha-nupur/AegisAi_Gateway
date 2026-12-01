::: {align="center"}
# AegisAI Gateway

### Enterprise AI Security & Governance Platform

**Secure. Govern. Observe. Every AI Request.**

An enterprise-grade AI Security & Governance Gateway between
applications or AI agents and AI model providers. AegisAI helps protect
sensitive information, enforce organizational policies, control model
access, and provide visibility into AI interactions.

[![Live
Demo](https://img.shields.io/badge/Live%20Demo-Visit%20AegisAI-7c3aed?style=for-the-badge)](https://aegis-ai-gateway-theta.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Source%20Code-181717?style=for-the-badge&logo=github)](https://github.com/neha-nupur/AegisAi_Gateway)
:::

------------------------------------------------------------------------

## Overview

AegisAI provides a centralized security and governance layer for
enterprise AI usage. Rather than allowing applications to communicate
directly with external AI providers, requests pass through AegisAI to be
authenticated, inspected for sensitive information, evaluated against
organizational policies, routed to an eligible model, and recorded for
auditing.

The platform is organized into six backend services, supported by
dedicated data stores and a React dashboard.

## Key Features

-   **Identity & Access Management** --- Organization registration,
    authentication, JWT access and refresh tokens, role-based access
    control (RBAC), and tenant isolation.
-   **AI Gateway** --- Central request entry point coordinating
    validation, privacy scanning, policy evaluation, model dispatch, and
    request lifecycle management.
-   **Privacy Scanner** --- Detects configured sensitive information,
    including PII and credential-like patterns, and supports masking or
    blocking before model dispatch.
-   **Policy & Approval** --- Evaluates governance rules and supports
    `ALLOW`, `BLOCK`, `MASK`, and approval workflows.
-   **Model & Provider Management** --- Manages provider/model
    configurations, model selection, routing, and dispatch to configured
    AI providers.
-   **Security Audit & Tracing** --- Captures security events, request
    traces, governance decisions, and operational evidence.
-   **Resilience** --- Supports timeouts, retries, circuit-breaker
    behavior, rate limiting, caching, and idempotency where configured.
-   **Enterprise Integrations** --- REST APIs and SOAP/XML
    interoperability support.
-   **Operational Dashboard** --- AI requests, traces, privacy scanning,
    policies, approvals, audit events, providers, organization settings,
    and team access.

## Live Demo

**Application:** <https://aegis-ai-gateway-theta.vercel.app>

The live deployment uses free-tier hosting. The backend may sleep after
inactivity, so the first request can take longer while it wakes up. AI
provider usage is subject to the configured provider account, API key,
quotas, and usage limits.

## System Architecture

### End-to-end request and data flow

The following diagram illustrates how a request travels from a client
through AegisAI, reaches an AI provider when permitted, and is persisted
in the appropriate data stores.

``` mermaid
flowchart TD
    CLIENT["Enterprise Application / AI Agent"]
    UI["AegisAI Web Dashboard<br/>React + Vite"]
    EDGE["Vercel Frontend + /api Proxy"]
    GATEWAY["AI Gateway<br/>Authentication · Validation · Orchestration"]
    IDENTITY["Identity & Access<br/>Organizations · Users · JWT · RBAC"]
    PRIVACY["Privacy Scanner<br/>PII / Secret Detection · Masking"]
    POLICY["Policy & Approval<br/>ALLOW · BLOCK · MASK · REQUIRE_APPROVAL"]
    APPROVAL["Human Approval Workflow"]
    ROUTER["Model & Provider<br/>Model Selection · Provider Adapter"]
    PROVIDER["External AI Provider<br/>Gemini · OpenAI · Other Configured Providers"]
    RESPONSE["AI Response"]
    AUDIT["Security Audit<br/>Events · Traces · Decisions"]

    PG1[("PostgreSQL<br/>aegis_identity")]
    PG2[("PostgreSQL<br/>aegis_gateway")]
    PG3[("PostgreSQL<br/>aegis_privacy")]
    PG4[("PostgreSQL<br/>aegis_policy")]
    PG5[("PostgreSQL<br/>aegis_model")]
    MONGO[("MongoDB<br/>aegis_audit")]
    REDIS[("Upstash Redis<br/>Rate Limits · Cache · Idempotency")]

    CLIENT --> EDGE
    UI --> EDGE
    EDGE --> GATEWAY
    EDGE --> IDENTITY
    GATEWAY --> IDENTITY
    GATEWAY --> PRIVACY
    PRIVACY --> POLICY
    POLICY -->|Approval required| APPROVAL
    APPROVAL -->|Approved request resumes controlled flow| ROUTER
    POLICY -->|Allowed / masked| ROUTER
    ROUTER --> PROVIDER
    PROVIDER --> ROUTER
    ROUTER --> RESPONSE
    RESPONSE --> EDGE

    GATEWAY -.-> AUDIT
    PRIVACY -.-> AUDIT
    POLICY -.-> AUDIT
    ROUTER -.-> AUDIT

    IDENTITY --- PG1
    GATEWAY --- PG2
    PRIVACY --- PG3
    POLICY --- PG4
    ROUTER --- PG5
    AUDIT --- MONGO
    GATEWAY --- REDIS
```

### Service responsibilities and data stores

  -----------------------------------------------------------------------
  Service                 Responsibility          Primary data store
  ----------------------- ----------------------- -----------------------
  Identity & Access       Organizations, users,   PostgreSQL ---
                          authentication,         `aegis_identity`
                          authorization           

  AI Gateway              AI request              PostgreSQL ---
                          orchestration and       `aegis_gateway`
                          request records         

  Privacy Scanner         Sensitive-data patterns PostgreSQL ---
                          and scan configuration  `aegis_privacy`

  Policy & Approval       Policies, versions,     PostgreSQL ---
                          approval requests       `aegis_policy`

  Model & Provider        Model/provider          PostgreSQL ---
                          configuration and usage `aegis_model`
                          metadata                

  Security Audit          Audit events and        MongoDB ---
                          request traces          `aegis_audit`

  Shared infrastructure   Rate limiting, caching, Upstash Redis
                          idempotency state       
  -----------------------------------------------------------------------

**Deployment note:** The codebase has six service boundaries. In the
current free-tier production deployment, the six Express services are
mounted in one unified Node.js process on Render under separate API
prefixes. They are logically separated in the codebase, but are not six
separately hosted Render instances.

### Production deployment topology

``` text
                         USERS
                           |
                           v
              Vercel — React / Vite Frontend
              aegis-ai-gateway-theta.vercel.app
                           |
                    /api/* proxy rewrite
                           |
                           v
              Render — Unified Node.js Backend
              aegisai-gateway-7bgw.onrender.com
                           |
       +-------------------+--------------------+
       |                   |                    |
       v                   v                    v
   Identity            AI Gateway          Privacy Scanner
   /api/identity       /api/gateway        /api/privacy
       |                   |                    |
       v                   v                    v
   Neon PostgreSQL    Neon PostgreSQL      Neon PostgreSQL
   aegis_identity     aegis_gateway        aegis_privacy

       +-------------------+--------------------+
       |                   |
       v                   v
 Policy & Approval     Model & Provider
 /api/policy           /api/model
       |                   |
       v                   v
 Neon PostgreSQL      Neon PostgreSQL
 aegis_policy         aegis_model
                           |
                           v
                  External AI Provider

       Security Audit: /api/audit
                |
                v
        MongoDB Atlas — aegis_audit

       AI Gateway shared coordination
                |
                v
        Upstash Redis — namespaced keys
```

**Production infrastructure:** Vercel (frontend), Render (backend), Neon
(PostgreSQL), MongoDB Atlas (audit data), and Upstash Redis (shared
coordination).

## Technology Stack

  Area                          Technologies
  ----------------------------- -----------------------------------------------
  Frontend                      React, TypeScript, Vite
  Backend                       Node.js, Express.js
  Architecture                  Six service modules in a monorepo
  API communication             REST, JSON, internal service-to-service HTTP
  Authentication                JWT access/refresh tokens, RBAC
  Relational database           PostgreSQL, Prisma ORM
  Audit/document database       MongoDB
  Cache and coordination        Redis, ioredis
  AI integration                Gemini and other configured provider adapters
  Enterprise interoperability   SOAP, XML, WSDL
  Testing                       Jest, Supertest, Vitest
  Containerization              Docker
  Hosting                       Vercel, Render, Neon, MongoDB Atlas, Upstash

## Repository Structure

``` text
AegisAi_Gateway/
├── AIGateway/                 # Central AI request orchestration
├── Identity/                  # Organizations, users, authentication, RBAC
├── PrivacyScanner/            # PII and secret detection
├── PolicyApproval/            # Policy evaluation and approval workflow
├── ModelProvider/             # Model registry, routing, provider adapters
├── SecurityAudit/             # Audit events and request traces
├── frontend/                  # React + Vite dashboard
├── packages/                  # Shared types, schemas, and utilities
├── scripts/
│   └── migrate-all.js         # Sequential Prisma migrations
├── docs/                      # Architecture and implementation documentation
├── Dockerfile.render          # Unified Render production image
├── server.unified.js          # Mounts all six services in one process
├── package.json               # npm workspaces and root scripts
└── README.md
```

*This is a high-level view of the main application areas; supporting
configuration, tests, deployment files, and documentation are also
present.*

## Getting Started

### Prerequisites

-   [Git](https://git-scm.com/)
-   [Node.js](https://nodejs.org/) --- use a version compatible with the
    repository's `package.json` and lockfile
-   npm
-   [Docker Desktop](https://www.docker.com/products/docker-desktop/) or
    Docker Engine for local containerized dependencies
-   An AI provider API key if you want to send requests to a real
    external model

### 1. Clone the repository

``` bash
git clone https://github.com/neha-nupur/AegisAi_Gateway.git
cd AegisAi_Gateway
```

### 2. Install dependencies

Run from the repository root:

``` bash
npm install
```

### 3. Configure environment variables

Create local environment files for the services you intend to run, using
the example environment files in the repository where available. Review
each service's configuration and provide the required local database
URLs, authentication secrets, internal service key, and provider
configuration.

Configuration categories include:

  -----------------------------------------------------------------------
  Category                            Variables
  ----------------------------------- -----------------------------------
  Runtime                             `NODE_ENV`, `PORT`, `LOG_LEVEL`

  PostgreSQL                          `IDENTITY_DATABASE_URL`,
                                      `GATEWAY_DATABASE_URL`,
                                      `PRIVACY_DATABASE_URL`,
                                      `POLICY_DATABASE_URL`,
                                      `MODEL_DATABASE_URL`

  MongoDB                             `MONGODB_URI`, `MONGODB_DATABASE`

  Redis                               `REDIS_URL`, `REDIS_KEY_PREFIX`

  Authentication                      `JWT_ACCESS_SECRET`,
                                      `JWT_REFRESH_SECRET`, `JWT_ISSUER`,
                                      `JWT_AUDIENCE`

  Internal service authentication     `INTERNAL_SERVICE_KEY`

  Provider credentials                `GEMINI_API_KEY` and/or credentials
                                      for other enabled providers

  Provider configuration encryption   `MODEL_PROVIDER_ENCRYPTION_KEY`

  Browser access                      `CORS_ORIGINS` and frontend API
                                      configuration
  -----------------------------------------------------------------------

**Security rules:**

-   Never commit `.env` files, database connection strings, JWT secrets,
    internal service keys, or provider API keys.
-   Use different secrets for local development and production.
-   Do not reuse production database credentials in local development.
-   Keep the internal service key consistent across services that
    authenticate internal requests.
-   Use strong, randomly generated authentication and encryption
    secrets.

### 4. Prepare the databases

The current service layout expects five PostgreSQL databases and one
MongoDB database. Redis is used for shared short-lived coordination.

For local development, create the databases and configure the
corresponding connection strings before running migrations:

``` text
IDENTITY_DATABASE_URL
GATEWAY_DATABASE_URL
PRIVACY_DATABASE_URL
POLICY_DATABASE_URL
MODEL_DATABASE_URL
```

Also configure:

``` text
MONGODB_URI
MONGODB_DATABASE
REDIS_URL
REDIS_KEY_PREFIX
```

### 5. Run database migrations

After all five PostgreSQL connection variables are configured, run this
from the repository root:

``` bash
node scripts/migrate-all.js
```

The script runs Prisma migrations for the five PostgreSQL-backed
services sequentially. Run it only against databases intended for this
local environment.

### 6. Build and run

Use the scripts and service-specific instructions defined in the
repository's `package.json` files. The production deployment uses
`server.unified.js` and `Dockerfile.render` to start the six services in
one process; local development may use the service-specific scripts.

To build the production-like Docker image:

``` bash
docker build -f Dockerfile.render -t aegisai-gateway .
```

Building the image does not start the application or provision
databases. Configure required environment variables and database
services before running the container.

## API Service Prefixes

The unified backend exposes these service prefixes:

  Service             API prefix
  ------------------- -----------------
  Identity & Access   `/api/identity`
  AI Gateway          `/api/gateway`
  Privacy Scanner     `/api/privacy`
  Policy & Approval   `/api/policy`
  Model & Provider    `/api/model`
  Security Audit      `/api/audit`

Backend health endpoints:

``` text
/health/live
/health/ready
```

-   **Liveness** indicates whether the backend process is running.
-   **Readiness** checks whether required supporting services and data
    stores are available.

Individual API routes may require authentication and appropriate
organization permissions.

## Authentication & Roles

AegisAI uses JWT-based authentication with access and refresh token
handling. Protected endpoints require a valid access token and enforce
role-based permissions.

  -----------------------------------------------------------------------
  Role                                Purpose
  ----------------------------------- -----------------------------------
  `ORGANIZATION_ADMIN`                Manages the organization, users,
                                      and governance configuration

  `DEVELOPER`                         Uses permitted AI gateway
                                      capabilities

  `SECURITY_AUDITOR`                  Reviews audit events, traces, and
                                      security activity
  -----------------------------------------------------------------------

Organization-scoped authorization helps prevent users from accessing
another tenant's protected resources.

## AI Request Lifecycle

1.  A user or application submits an AI request to the gateway.
2.  Identity and authorization are validated.
3.  The gateway validates the request and applies configured request
    controls.
4.  The Privacy Scanner inspects the prompt for configured PII and
    secrets.
5.  The Policy & Approval service evaluates applicable governance rules.
6.  The request is allowed, blocked, masked, or held for approval.
7.  If permitted, the Model & Provider service selects and invokes a
    configured AI provider.
8.  The gateway returns the response to the caller.
9.  Security events and trace information are recorded for visibility
    and investigation.

A blocked request should not be dispatched to the external model
provider.

## Testing

Run tests from the repository root or from the relevant workspace using
the scripts defined in each package.

Examples of service-level commands used during development:

``` bash
npm --prefix AIGateway run test:unit
npm --prefix PrivacyScanner run test:unit
npm --prefix PolicyApproval run test:unit
npm --prefix ModelProvider run test:unit
npm --prefix SecurityAudit run test:unit
```

Frontend checks:

``` bash
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

Check each workspace's `package.json` for its exact available scripts.
Integration and end-to-end tests may require the relevant databases and
services to be running.

## Deployment

The current public deployment is split between frontend and backend
hosting:

-   **Frontend:** Vercel
-   **Backend:** Render using `Dockerfile.render` and
    `server.unified.js`
-   **PostgreSQL:** Neon
-   **MongoDB:** MongoDB Atlas
-   **Redis:** Upstash

The Vercel frontend uses an `/api/*` rewrite to forward API requests to
the Render backend. This keeps browser requests on the frontend origin
and avoids requiring the frontend to call each backend service directly.

### Free-tier considerations

-   Render free instances can spin down after inactivity. The first
    request after idle time may take noticeably longer.
-   Free-tier services have resource, storage, connection, and usage
    limits that may change.
-   External AI provider calls are subject to provider quotas, rate
    limits, and billing.
-   This deployment is suitable for demonstration and learning. Evaluate
    reliability, capacity, security, and compliance requirements before
    using it for production enterprise workloads.

## Security Considerations

AegisAI provides security controls, but no automated scanner can
guarantee detection of every secret or personal-data format. Detection
depends on configured patterns and policy rules.

For real deployments:

-   Store secrets in a managed secret store or hosting-provider
    environment settings.
-   Enforce HTTPS for external traffic.
-   Rotate credentials if they are accidentally exposed.
-   Restrict database network access where the hosting platform permits
    it.
-   Use least-privilege database users and service permissions.
-   Review policies and privacy patterns for the data handled by your
    organization.
-   Avoid placing real credentials or personal data in screenshots,
    issue reports, test prompts, or public logs.

## Contributing

Contributions and suggestions are welcome.

1.  Fork the repository.
2.  Create a feature branch.
3.  Make focused changes and add or update tests.
4.  Run relevant tests and checks.
5.  Open a pull request describing the change.

Do not include secrets, production data, or environment files in
commits.

## Project Status

The current hosted version has been verified for organization signup,
administrator login, token refresh and revocation, role-based access
checks, service connectivity, and a successful AI Playground request
through the configured Gemini provider. A sensitive-credential test was
also blocked by the privacy/security controls.

This describes the tested deployment state; it is not a guarantee that
every provider, policy configuration, or production workload has been
exhaustively tested.

## License

No license has been specified yet. Unless a license is added to this
repository, the default copyright restrictions apply.

------------------------------------------------------------------------

::: {align="center"}
**AegisAI --- Secure. Govern. Observe.**

Built to make enterprise AI interactions more controlled, transparent,
and accountable.

[Live Demo](https://aegis-ai-gateway-theta.vercel.app) · [GitHub
Repository](https://github.com/neha-nupur/AegisAi_Gateway)
:::
