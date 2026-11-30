# AegisAI Gateway — Production Deployment Guide

This guide explains how to deploy the complete **AegisAI Gateway** stack (React/Nginx frontend, 6 backend microservices, PostgreSQL 16, MongoDB 7, Redis 7, and Nginx reverse proxy) on a Linux server using Docker Compose.

---

## 1. Production Architecture

```
Internet (HTTP :80 / HTTPS :443)
        │
        ▼
┌───────────────────────────────────────────┐
│   Nginx Reverse Proxy (aegis_edge +       │
│                        aegis_internal)    │
│  /              → frontend:80             │
│  /api/identity/ → identity:3000           │
│  /api/gateway/  → ai-gateway:3001         │
│  /api/privacy/  → privacy-scanner:3002    │
│  /api/policy/   → policy-approval:3003    │
│  /api/model/    → model-provider:3004     │
│  /api/audit/    → security-audit:3005     │
└───────────────────────────────────────────┘
        │ (Private internal Docker network: aegis_internal)
        ├──► PostgreSQL 16 (5 isolated DBs & least-privilege roles)
        ├──► MongoDB 7     (authenticated aegis_audit DB)
        └──► Redis 7       (authenticated AOF persistence)
```

- **No database or backend service ports** are published to the host network (`0.0.0.0`).
- Only `reverse-proxy` exposes ports `80` and `443`.
- `model-provider` attaches to `aegis_egress` for outbound HTTPS calls to OpenAI / Anthropic / Gemini / Groq APIs.
- All 5 Prisma services automatically run `prisma migrate deploy` on container startup before launching Node.js.

---

## 2. Prerequisites

- Linux server (Ubuntu 22.04/24.04 or Debian 12 recommended, >= 4 GB RAM, >= 2 vCPU)
- Docker Engine 24+ and Docker Compose v2 (`docker compose version`)
- Domain name pointed to your server's public IP (if enabling HTTPS)

---

## 3. Configure Production Environment

1. Copy the production template:
   ```bash
   cp .env.production.example .env.prod
   chmod 600 .env.prod
   ```

2. Generate strong secrets for every placeholder in `.env.prod`:
   ```bash
   # Generate 64-char hex secrets (for JWT, INTERNAL_SERVICE_KEY, ENCRYPTION_KEY, ADMIN_BOOTSTRAP_KEY)
   openssl rand -hex 32

   # Generate strong passwords (for Postgres, MongoDB, Redis)
   openssl rand -base64 24
   ```

3. Set `CORS_ORIGINS` to your actual public origin(s), e.g.:
   ```env
   CORS_ORIGINS=https://aegis.yourdomain.com
   ```
   > **Note:** Wildcard `*` is rejected in `NODE_ENV=production`.

4. Add at least one LLM provider API key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GROQ_API_KEY`) if you want live AI completions.

---

## 4. Validate, Build, and Start

```bash
# 1. Validate Compose configuration
docker compose --env-file .env.prod -f docker-compose.prod.yml config -q

# 2. Build all images
docker compose --env-file .env.prod -f docker-compose.prod.yml build

# 3. Start the entire stack in detached mode
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d

# 4. Check container health status
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
```

Verify the reverse proxy health and frontend:
```bash
curl -i http://localhost/proxy-health
curl -i http://localhost/api/identity/health/ready
curl -i http://localhost/api/gateway/health/ready
```

---

## 5. Enable HTTPS (TLS)

1. Obtain TLS certificates (for example, using Certbot/Let's Encrypt on the host):
   ```bash
   sudo certbot certonly --standalone -d your-domain.example.com
   mkdir -p ./nginx/certs
   sudo cp /etc/letsencrypt/live/your-domain.example.com/fullchain.pem ./nginx/certs/
   sudo cp /etc/letsencrypt/live/your-domain.example.com/privkey.pem ./nginx/certs/
   ```
2. Uncomment the `server { listen 443 ssl http2; ... }` block in `nginx/nginx.conf` and set `server_name`.
3. Uncomment `- ./nginx/certs:/etc/nginx/certs:ro` in `docker-compose.prod.yml`.
4. Reload the reverse proxy:
   ```bash
   docker compose --env-file .env.prod -f docker-compose.prod.yml up -d reverse-proxy
   ```

---

## 6. Secure Database Administration

Database ports are **never** exposed publicly. To inspect databases safely:

- **Direct `psql` / `mongosh` / `redis-cli` inside containers:**
  ```bash
  # PostgreSQL
  docker compose --env-file .env.prod -f docker-compose.prod.yml exec postgres psql -U postgres

  # MongoDB
  docker compose --env-file .env.prod -f docker-compose.prod.yml exec mongo mongosh -u "$MONGO_ROOT_USER" -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin

  # Redis
  docker compose --env-file .env.prod -f docker-compose.prod.yml exec redis redis-cli -a "$REDIS_PASSWORD" ping
  ```

---

## 7. Operations: Logs, Updates, and Stop

```bash
# View logs for a specific service
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f ai-gateway

# Stop all containers (preserves database volumes)
docker compose --env-file .env.prod -f docker-compose.prod.yml down
```

