# AegisAI Gateway — Enterprise AI Security & Governance Platform

<p align="center"><strong>Secure. Govern. Observe. Every AI Request.</strong></p>

<p align="center">
  An enterprise-grade AI Security &amp; Governance Gateway that protects sensitive information, enforces organizational policies, and provides visibility into AI interactions through a distributed microservices architecture.
</p>

<p align="center">
  <a href="https://aegis-ai-gateway-theta.vercel.app">Live Demo</a> ·
  <a href="https://github.com/neha-nupur/AegisAi_Gateway">GitHub Repository</a>
</p>

---

## Overview

As organizations increasingly integrate Large Language Models (LLMs) into their applications, sensitive information can unintentionally be exposed to external AI providers. Uncontrolled AI usage also creates challenges around access management, compliance, cost governance, and accountability.

**AegisAI Gateway** addresses these challenges by introducing a centralized security and governance layer between applications and AI model providers.

Instead of sending prompts directly to an LLM, applications send their requests through AegisAI. The platform evaluates each request, detects sensitive information, applies masking or blocking rules, checks organizational policies, routes approved requests to configured AI providers, and records security audit events.

AegisAI is designed around six independent backend microservices and a React-based management dashboard.

### Live Application

| Component          | Deployment                                                                             |
| ------------------ | -------------------------------------------------------------------------------------- |
| Frontend Dashboard | [https://aegis-ai-gateway-theta.vercel.app](https://aegis-ai-gateway-theta.vercel.app) |
| Backend API        | [https://aegisai-gateway-7bgw.onrender.com](https://aegisai-gateway-7bgw.onrender.com) |
| Frontend Hosting   | Vercel                                                                                 |
| Backend Hosting    | Render                                                                                 |

> **Deployment note:** The production backend uses a unified single-process deployment that mounts all six Express services under separate API prefixes. This preserves their logical separation while keeping hosting requirements manageable.

---

## Key Features

### 1. AI Security Gateway

- Centralized entry point for AI inference requests.
- Multi-stage request processing and orchestration.
- Request lifecycle tracking and normalized AI responses.
- Redis-backed rate limiting and idempotency protection.
- Correlation IDs and distributed trace tracking.

### 2. Privacy & Data Loss Prevention

- Detects sensitive information, including PII, credentials, and other configured data categories.
- Supports sensitive-data masking and sanitization.
- Provides a preflight privacy scan before executing requests.
- Supports configurable scanning categories and custom patterns.
- Supports `ALLOW`, `MASK`, and `BLOCK` privacy decisions.
- Helps prevent sensitive information from reaching external AI providers.

### 3. Policy & Governance

- Configurable organizational policies.
- Priority-based policy evaluation.
- Supports `ALLOW`, `DENY`, and `REQUIRE_APPROVAL` decisions.
- Human approval workflows for requests requiring additional review.
- Policy versioning and governance controls.

### 4. Identity & Access Management

- Self-service organization registration.
- Automatic creation of the initial organization administrator.
- Secure password hashing using Argon2id.
- JWT-based authentication with access and refresh tokens.
- Refresh-token rotation and revocation.
- Role-Based Access Control (RBAC).
- Organization-level tenant isolation.
- Developer and team-member management.

### 5. Multi-Provider AI Integration

- Centralized model-provider management.
- Provider adapters for supported AI services.
- Google Gemini integration.
- OpenAI-compatible provider integration.
- Anthropic provider integration.
- Ollama/local-provider support where configured.
- Deterministic mock provider for testing without live model calls.
- Provider configuration and credential encryption.
- Model usage and token telemetry.

### 6. Security Audit & Observability

- Distributed security event collection.
- Trace-based request investigation.
- HMAC-SHA256-based tamper-evident audit event signing.
- Audit integrity verification.
- Request history and filtering.
- Dashboard telemetry and service health visibility.

### 7. Management Dashboard

- Interactive platform overview.
- AI Playground for submitting and testing prompts.
- Privacy scan preview and masking visualization.
- AI request history and detailed request inspection.
- Distributed trace viewer.
- Privacy Scanner configuration.
- Policy management and approval center.
- Model provider management.
- Organization and developer management.
- Security audit explorer.
- Dark and light themes.

---

## System Architecture

AegisAI follows a microservices architecture. Each backend service owns a specific responsibility and its corresponding data store.

```mermaid
flowchart TD
    U["User / Client Application"] --> FE["React + Vite Frontend"]
    FE --> GW["AI Gateway"]

    subgraph SERVICES["AegisAI Backend Microservices"]
        ID["Identity & Access"]
        GW
        PS["Privacy Scanner"]
        PA["Policy & Approval"]
        MP["Model Provider"]
        SA["Security Audit"]
    end

    GW --> ID
    GW --> PS
    GW --> PA
    GW --> MP
    GW --> SA

    subgraph DATA["Data Layer"]
        PG1[("Identity PostgreSQL")]
        PG2[("Gateway PostgreSQL")]
        PG3[("Privacy PostgreSQL")]
        PG4[("Policy PostgreSQL")]
        PG5[("Model PostgreSQL")]
        MG[("MongoDB")]
        RD[("Redis")]
    end

    ID --> PG1
    GW --> PG2
    GW --> RD
    PS --> PG3
    PA --> PG4
    MP --> PG5
    SA --> MG

    MP --> LLM["External AI Model Providers"]
```

### Microservices Overview

| Service           | Local Port | Database           | Responsibility                                                       |
| ----------------- | ---------: | ------------------ | -------------------------------------------------------------------- |
| Identity Service  |     `3000` | PostgreSQL         | Authentication, organizations, users, RBAC and tenant isolation      |
| AI Gateway        |     `3001` | PostgreSQL + Redis | Request orchestration, rate limiting, idempotency and model dispatch |
| Privacy Scanner   |     `3002` | PostgreSQL         | Sensitive-data detection, masking and privacy decisions              |
| Policy & Approval |     `3003` | PostgreSQL         | Policy evaluation, governance and approval workflows                 |
| Model Provider    |     `3004` | PostgreSQL         | Model registry, provider adapters and inference                      |
| Security Audit    |     `3005` | MongoDB            | Audit events, distributed traces and integrity verification          |
| Frontend          |     `5173` | Browser            | User interface and management dashboard                              |

### Technology Stack

| Category                | Technologies                                                             |
| ----------------------- | ------------------------------------------------------------------------ |
| Frontend                | React 19, TypeScript, Vite                                               |
| Styling                 | Tailwind CSS                                                             |
| Routing                 | React Router                                                             |
| Server State            | TanStack Query                                                           |
| Backend                 | Node.js, Express.js                                                      |
| Backend Languages       | TypeScript and JavaScript                                                |
| Authentication          | JWT, Argon2id                                                            |
| Relational Database     | PostgreSQL                                                               |
| ORM                     | Prisma                                                                   |
| Document Database       | MongoDB                                                                  |
| Caching & Rate Limiting | Redis, ioredis                                                           |
| AI Integration          | Gemini, OpenAI-compatible APIs, Anthropic and configured local providers |
| Validation              | Zod, AJV                                                                 |
| Logging                 | Pino                                                                     |
| Testing                 | Jest, Vitest, Supertest                                                  |
| Containerization        | Docker, Docker Compose                                                   |
| Frontend Deployment     | Vercel                                                                   |
| Backend Deployment      | Render                                                                   |

---

## AI Request Lifecycle

Every AI request is processed through a controlled pipeline before reaching an external model provider.

```mermaid
flowchart TD
    A["1. Client submits AI prompt"] --> B["2. Identity and access verification"]
    B --> C["3. AI Gateway receives request"]
    C --> D["4. Rate limiting and idempotency"]
    D --> E["5. Privacy Scanner analyzes prompt"]
    E --> F{"Sensitive data found?"}

    F -->|"Block"| X["Request blocked"]
    F -->|"Mask / Allow"| G["6. Sanitized prompt"]

    G --> H["7. Policy evaluation"]
    H --> I{"Policy decision"}

    I -->|"DENY"| X
    I -->|"REQUIRE_APPROVAL"| J["Human approval workflow"]
    I -->|"ALLOW"| K["8. Model Provider dispatch"]

    J -->|"Approved"| K
    J -->|"Rejected"| X

    K --> L["9. External AI provider"]
    L --> M["10. Response processing"]
    M --> N["11. Security audit event"]
    N --> O["12. Normalized response to client"]
```

*The diagram presents the major stages of the request lifecycle; individual services perform additional validation, persistence, error handling, and observability operations.*

### Example

Suppose an employee submits the following prompt:

```text
Please analyze this customer record:

Name: John Smith
Email: john@example.com
API_KEY: sk_live_example_sensitive_value
```

AegisAI can:

1. Receive and authenticate the request.
2. Identify sensitive information in the prompt.
3. Apply the configured masking or blocking decision.
4. Evaluate organizational policies.
5. Dispatch only an approved, sanitized prompt to the selected model.
6. Record the request lifecycle and security events.
7. Return the AI response and associated request information.

**Important:** AegisAI's privacy controls depend on the configured detection patterns and policies. It should not be treated as a guarantee that every possible secret or sensitive-data format will always be detected.

---

## Repository Structure

The repository is organized as a monorepo containing the frontend, six backend services, shared packages, deployment configuration, and supporting scripts.

```text
AegisAi_Gateway/
│
├── Identity/                  # Authentication and identity service
├── AIGateway/                 # Central AI request gateway
├── PrivacyScanner/            # PII and secret detection
├── PolicyApproval/            # Policy evaluation and approval workflow
├── ModelProvider/             # Model registry, routing, provider adapters
├── SecurityAudit/             # Audit events and request traces
├── frontend/                  # React + Vite dashboard
├── packages/                  # Shared types, schemas, and utilities
├── scripts/
│   └── migrate-all.js         # Sequential Prisma migrations
├── docs/
│   └── production-deployment.md   # Self-hosted Docker Compose deployment guide
├── Dockerfile.render          # Unified Render production image
├── server.unified.js          # Mounts all six services in one process
├── package.json               # npm workspaces and root scripts
└── README.md
```

*Some directories and files may evolve as the project develops. Refer to the repository for the current implementation.*

---

## Getting Started — Local Installation

Follow these instructions to clone and run AegisAI on your local machine.

### Prerequisites

Install the following tools before proceeding:

| Requirement         | Purpose                                |
| ------------------- | -------------------------------------- |
| Git                 | Clone the repository                   |
| Node.js 22 or newer | Run frontend and backend services      |
| npm                 | Install dependencies                   |
| Docker Desktop      | Run local databases and infrastructure |
| Docker Compose      | Manage infrastructure containers       |

Verify your installation:

```bash
node --version
npm --version
git --version
docker --version
docker compose version
```

### 1. Clone the Repository

```bash
git clone https://github.com/neha-nupur/AegisAi_Gateway.git
```

Navigate into the project:

```bash
cd AegisAi_Gateway
```

### 2. Install Dependencies

Install the root dependencies:

```bash
npm install
```

If the repository's root installation does not install all service dependencies, install them individually:

```bash
npm --prefix Identity install
npm --prefix AIGateway install
npm --prefix PrivacyScanner install
npm --prefix PolicyApproval install
npm --prefix ModelProvider install
npm --prefix SecurityAudit install
npm --prefix frontend install
```

### 3. Configure Environment Variables

Create the required local environment files using the configuration templates provided in the repository, if available.

Do not commit `.env` files or expose API keys, database credentials, JWT secrets, or internal service keys.

The following table describes the principal configuration categories:

| Variable / Configuration        | Purpose                                       |
| ------------------------------- | --------------------------------------------- |
| `NODE_ENV`                      | Runtime environment                           |
| `IDENTITY_DATABASE_URL`         | Identity PostgreSQL connection                |
| `GATEWAY_DATABASE_URL`          | Gateway PostgreSQL connection                 |
| `PRIVACY_DATABASE_URL`          | Privacy Scanner PostgreSQL connection         |
| `POLICY_DATABASE_URL`           | Policy & Approval PostgreSQL connection       |
| `MODEL_DATABASE_URL`            | Model Provider PostgreSQL connection          |
| `MONGODB_URI`                   | MongoDB connection                            |
| `MONGODB_DATABASE`              | Audit database name                           |
| `REDIS_URL`                     | Redis connection                              |
| `REDIS_KEY_PREFIX`              | Redis namespace isolation                     |
| `JWT_ACCESS_SECRET`             | Access-token signing secret                   |
| `JWT_REFRESH_SECRET`            | Refresh-token signing secret                  |
| `INTERNAL_SERVICE_KEY`          | Authentication between internal microservices |
| `MODEL_PROVIDER_ENCRYPTION_KEY` | Provider credential encryption                |
| `GEMINI_API_KEY`                | Google Gemini API access                      |
| `CORS_ORIGINS`                  | Permitted frontend origins                    |

Additional provider credentials and service-specific settings may be required depending on the enabled integrations.

**Security requirements:**

- Use strong, unique secrets for every environment.
- Never use development credentials in production.
- Never expose backend secrets through frontend `VITE_*` variables.
- Keep internal service credentials private.
- Use separate database credentials for local development and production.

### 4. Start Local Infrastructure

Start PostgreSQL, Redis, and MongoDB using Docker Compose:

```bash
docker compose -f docker-compose.infra.yml up -d
```

Check the running containers:

```bash
docker ps
```

Ensure all required infrastructure containers are healthy before starting the application.

### 5. Initialize the Databases

AegisAI uses five separate PostgreSQL databases and one MongoDB database.

For a fresh local environment:

1. Create the five PostgreSQL databases required by the services.
2. Configure their connection strings.
3. Create the MongoDB database and configure its connection string.
4. Generate the Prisma clients for the five PostgreSQL-backed services.
5. Apply the committed Prisma migrations.

The repository includes a migration orchestrator:

```bash
node scripts/migrate-all.js
```

Run this command only after configuring the five database URLs and ensuring the databases are available.

> Use Prisma migrations for schema initialization. Avoid using `prisma db push` as a replacement for the committed migration history in production.

### 6. Build the Identity Service

The Identity service uses TypeScript and requires compilation:

```bash
npm --prefix Identity run build
```

### 7. Start the Application

Use the root launcher scripts defined in `package.json`:

- `npm run start` — start all six backend microservices and the React frontend together
- `npm run start:services` — start all six backend microservices locally
- `npm run start:frontend` — start the Vite development server
- `npm run start:unified` — run `server.unified.js` (unified single-process mode)

Alternatively, start individual services in separate terminals:

```bash
npm --prefix Identity run start
npm --prefix AIGateway run start
npm --prefix PrivacyScanner run start
npm --prefix PolicyApproval run start
npm --prefix ModelProvider run start
npm --prefix SecurityAudit run start
npm --prefix frontend run dev
```

The hosted Render deployment uses `server.unified.js` and `Dockerfile.render` to mount all six services in one process; see [docs/production-deployment.md](docs/production-deployment.md) for self-hosted Docker Compose deployment.

### 8. Open the Application

Once the services are running, open:

```text
http://localhost:5173
```

Useful routes:

| Route           | Description                |
| --------------- | -------------------------- |
| `/`             | Public landing page        |
| `/get-started`  | Organization onboarding    |
| `/login`        | Authentication             |
| `/docs`         | Technical documentation    |
| `/overview`     | Main dashboard             |
| `/playground`   | AI Playground              |
| `/requests`     | AI request history         |
| `/traces`       | Distributed request traces |
| `/privacy`      | Privacy Scanner            |
| `/policies`     | Policy management          |
| `/approvals`    | Approval Center            |
| `/models`       | Model management           |
| `/audit`        | Security audit             |
| `/organization` | Organization management    |
| `/developers`   | Developer management       |

---

  Service             API prefix       Key endpoints
  ------------------- ---------------- -----------------------------------------------------------
  Identity & Access   `/api/identity`  `/v1/organizations`, `/v1/auth/login`, `/v1/auth/refresh`, `/v1/users`
  AI Gateway          `/api/gateway`   `/v1/ai-requests`, `/v1/ai-requests/:id`, `/v1/ai-requests/:id/trace`
  Privacy Scanner     `/api/privacy`   `/v1/scan`, `/v1/config`, `/v1/config/patterns`
  Policy & Approval   `/api/policy`    `/v1/policies`, `/v1/evaluate`, `/v1/approvals`
  Model & Provider    `/api/model`     `/v1/models`, `/v1/providers`, `/v1/usage`
  Security Audit      `/api/audit`     `/v1/events`, `/v1/traces/:traceId`, `/v1/events/:id/verify`

Each service also includes an OpenAPI specification under `<Service>/openapi/`.

AegisAI is deployed using a hybrid hosting architecture.

| Component  | Platform      | Configuration                   |
| ---------- | ------------- | ------------------------------- |
| Frontend   | Vercel        | React/Vite static application   |
| Backend    | Render        | Unified Node.js process         |
| PostgreSQL | Neon          | Five isolated service databases |
| MongoDB    | MongoDB Atlas | Audit event storage             |
| Redis      | Upstash       | Rate limiting and idempotency   |

### Backend Deployment

The backend uses:

- `Dockerfile.render` for the production container image.
- `server.unified.js` to mount all six services in one Node.js process.
- `/api/identity`
- `/api/gateway`
- `/api/privacy`
- `/api/policy`
- `/api/model`
- `/api/audit`

The unified entry point allows the platform to run on a single container instance while retaining individual service modules and API boundaries.

### Frontend Deployment

The frontend is deployed separately on Vercel.

The deployment includes:

- Vite production build.
- SPA route fallback.
- API proxy rewrites to the Render backend.
- Configured CORS origins.

### Free-Tier Hosting Considerations

The current deployment uses free-tier hosting resources.

- Render free instances can spin down after inactivity.
- The first request after inactivity may experience a cold-start delay.
- Database and hosting providers may enforce usage and connection limits.
- External AI provider requests may incur separate charges.

The live deployment is intended for demonstration, learning, and portfolio purposes. Production workloads should use appropriately sized infrastructure and monitoring.

---

## Authentication & Security

AegisAI implements several layers of application security.

### Authentication

- Argon2id password hashing.
- JWT-based access authentication.
- Refresh-token rotation.
- Refresh-token revocation on logout.

### Authorization

- Role-Based Access Control.
- Organization-level tenant isolation.
- Protected API endpoints.
- Internal service authentication using `X-Internal-Service-Key`.

### Privacy

- Configurable sensitive-data detection.
- Masking and sanitization before model dispatch.
- Policy-based request blocking.
- Privacy scanning of supported request data.

### Infrastructure & Audit

- Environment-based secrets management.
- Redis key namespace isolation.
- Encrypted provider credentials.
- HMAC-SHA256 audit event signing.
- Structured application logging with sensitive-field redaction.

---

## Testing & Verification

The project includes unit tests, integration tests, and frontend tests across its services.

### Run Individual Test Suites

```bash
npm --prefix AIGateway run test:unit
npm --prefix PrivacyScanner run test:unit
npm --prefix PolicyApproval run test:unit
npm --prefix ModelProvider run test:unit
npm --prefix SecurityAudit run test:unit
```

Identity and frontend test commands:

```bash
npm --prefix Identity test
npm --prefix frontend test -- --run
```

Check each package's `package.json` for its available test scripts.

### Production Build

Build the frontend:

```bash
npm --prefix frontend run build
```

Build the Identity service:

```bash
npm --prefix Identity run build
```

### Important Verified Workflows

The project has undergone verification of:

- Organization registration and administrator creation.
- Login, logout, and refresh-token rotation.
- Invalid-password rejection.
- Duplicate organization rejection.
- Role-based access control.
- Cross-tenant access restrictions.
- Protected endpoint authentication.
- Internal microservice authentication.
- Privacy scanning and request blocking.
- Successful live AI inference.
- Request telemetry and audit event collection.
- Frontend state reset between Playground requests.

---

## API Overview

The backend exposes REST APIs through the following service prefixes:

| Service           | API Prefix      |
| ----------------- | --------------- |
| Identity          | `/api/identity` |
| AI Gateway        | `/api/gateway`  |
| Privacy Scanner   | `/api/privacy`  |
| Policy & Approval | `/api/policy`   |
| Model Provider    | `/api/model`    |
| Security Audit    | `/api/audit`    |

Example API operations include:

| Operation                 | Method | Endpoint                         |
| ------------------------- | ------ | -------------------------------- |
| Organization registration | POST   | `/api/identity/v1/organizations` |
| User login                | POST   | `/api/identity/v1/auth/login`    |
| Current user              | GET    | `/api/identity/v1/auth/me`       |
| Submit AI request         | POST   | `/api/gateway/v1/ai-requests`    |
| Privacy scan              | POST   | `/api/privacy/v1/scan`           |
| Policy evaluation         | POST   | `/api/policy/v1/evaluate`        |

Authentication-protected endpoints require the appropriate authorization credentials. Internal service endpoints additionally enforce internal service authentication where configured.

Refer to the application's documentation and route definitions for complete request and response schemas.

---

## Troubleshooting

### Database Connection Failure

Check that:

- Docker Desktop is running.
- PostgreSQL, Redis, and MongoDB containers are healthy.
- Database connection URLs are correct.
- All required databases exist.
- Prisma migrations have been applied.

### Internal Service Authentication Failure

Check that:

- `INTERNAL_SERVICE_KEY` is configured consistently across the relevant services.
- The AI Gateway sends the `X-Internal-Service-Key` header to downstream services.
- No environment-specific configuration is missing.

Never print or share the actual internal key when debugging.

### AI Request Blocked

A request may be blocked because:

- Sensitive information was detected.
- A privacy rule requires blocking.
- An organizational policy denied the request.
- An approval requirement has not been satisfied.

Review the Privacy Scanner result, policy decision, and request trace.

### AI Provider Errors

Check that:

- The selected provider is enabled.
- Its API credentials are configured.
- The requested model is available.
- The provider host is permitted by the outbound-host configuration.
- The provider has not exceeded its usage limits.

### Slow First Request

The production backend runs on a free Render instance, which may sleep after inactivity. The first request can take significantly longer than subsequent requests.

---

## Future Improvements

Potential areas for further development include:

- Streaming AI responses.
- Expanded privacy detection and configurable detection engines.
- Additional AI provider integrations.
- Advanced analytics and compliance reporting.
- More granular policy conditions and governance controls.
- Automated deployment and CI/CD workflows.
- Production-grade scaling and distributed deployment.
- Advanced alerting and operational monitoring.

---

## Contributing

Contributions, suggestions, and bug reports are welcome.

To contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run relevant tests.
5. Commit your changes with a descriptive message.
6. Open a pull request.

```bash
git checkout -b feature/your-feature-name
git add .
git commit -m "feat: describe your changes"
git push origin feature/your-feature-name
```

Please do not include credentials, `.env` files, database dumps, or other sensitive information in commits.

---

## Copyright & Ownership

© 2026 Neha Nupur. All Rights Reserved.

AegisAI is an independently developed project created and maintained by Neha Nupur.

The source code, architecture, implementation, design, documentation, and associated project materials are protected by applicable copyright laws.

No part of this project may be copied, redistributed, modified, or used for commercial purposes without prior written permission from the author, except where explicitly permitted.

**Built with curiosity, designed for security.**

Unless a license is added, the default copyright restrictions apply. Please contact the repository owner before redistributing or using the project beyond applicable legal exceptions.

---

## Author

**Neha Nupur**

MCA Student | IIIT Vadodara

GitHub: [@neha-nupur](https://github.com/neha-nupur)

---

<p align="center">
  <strong>AegisAI Gateway</strong><br />
  Making AI interactions more secure, governed, and observable.
</p>
