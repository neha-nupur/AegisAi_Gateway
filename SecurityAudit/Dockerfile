# Multi-stage Dockerfile for AegisAI Security & Audit Service

FROM node:24-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --omit=dev

FROM node:24-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=3005

COPY --chown=node:node package*.json ./
COPY --from=builder --chown=node:node /usr/src/app/node_modules ./node_modules
COPY --chown=node:node src ./src
COPY --chown=node:node openapi ./openapi

EXPOSE 3005

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3005/health/live || exit 1

CMD ["node", "src/server.js"]
