// Unified Single-Process Entrypoint for AegisAI Gateway (Render Free / 512MB Optimized)
// Mounts all 6 independent Express microservice apps inside one Node.js process.

const path = require('path');

// Load .env if present (root .env first, then Identity/.env for any missing local dev keys)
try {
  const fs = require('fs');
  const dotenv = require('./AIGateway/node_modules/dotenv');
  const rootEnv = path.resolve(__dirname, '.env');
  const fallbackEnv = path.resolve(__dirname, 'Identity', '.env');
  if (fs.existsSync(rootEnv)) {
    dotenv.config({ path: rootEnv });
  }
  if (fs.existsSync(fallbackEnv)) {
    dotenv.config({ path: fallbackEnv });
  }
} catch {
  // Ignore if dotenv is not present or .env does not exist
}

const PORT = parseInt(process.env.PORT || '10000', 10);
const LOOPBACK_BASE = `http://127.0.0.1:${PORT}`;

// Configure internal service-to-service URLs to target the unified server's mounted prefixes
if (process.env.UNIFIED_PRESERVE_EXTERNAL_URLS !== 'true') {
  process.env.IDENTITY_SERVICE_URL = `${LOOPBACK_BASE}/api/identity`;
  process.env.AI_GATEWAY_URL = `${LOOPBACK_BASE}/api/gateway`;
  process.env.AIGATEWAY_SERVICE_URL = `${LOOPBACK_BASE}/api/gateway`;
  process.env.PRIVACY_SCANNER_URL = `${LOOPBACK_BASE}/api/privacy`;
  process.env.POLICY_SERVICE_URL = `${LOOPBACK_BASE}/api/policy`;
  process.env.MODEL_PROVIDER_SERVICE_URL = `${LOOPBACK_BASE}/api/model`;
  process.env.SECURITY_AUDIT_SERVICE_URL = `${LOOPBACK_BASE}/api/audit`;
}

const express = require('./AIGateway/node_modules/express');
const { logger } = require('./AIGateway/src/utils/logger');

// Import the 6 Express applications (without calling their individual server.js listeners)
const { app: identityApp } = require('./Identity/dist/app');
const { app: gatewayApp } = require('./AIGateway/src/app');
const { app: privacyApp } = require('./PrivacyScanner/src/app');
const { app: policyApp } = require('./PolicyApproval/src/app');
const { app: modelApp } = require('./ModelProvider/src/app');
const auditApp = require('./SecurityAudit/src/app');

// Import infrastructure lifecycle managers
const identityDb = require('./Identity/dist/config/database');
const gatewayDb = require('./AIGateway/src/config/database');
const gatewayRedis = require('./AIGateway/src/config/redis');
const privacyDb = require('./PrivacyScanner/src/config/database');
const policyDb = require('./PolicyApproval/src/config/database');
const modelDb = require('./ModelProvider/src/config/database');
const { database: auditDb } = require('./SecurityAudit/src/config/database');
const { auditEventRepository } = require('./SecurityAudit/src/repositories/auditEvent.repository');

const rootApp = express();
rootApp.set('trust proxy', 1);

// Unified Liveness Probe
rootApp.get('/health/live', (_req, res) => {
  res.status(200).json({
    status: 'UP',
    mode: 'unified-single-process',
    timestamp: new Date().toISOString(),
    services: ['identity', 'ai-gateway', 'privacy-scanner', 'policy-approval', 'model-provider', 'security-audit']
  });
});

// Unified Readiness Probe (verifies all 5 PostgreSQL DBs, Redis, and MongoDB)
rootApp.get('/health/ready', async (_req, res) => {
  try {
    const [identityHealth, gatewayPg, redisOk, privacyPg, policyPg, modelPg, mongoHealth] = await Promise.all([
      identityDb.checkDatabaseHealth(),
      gatewayDb.checkDatabaseHealth(),
      gatewayRedis.checkRedisHealth(),
      privacyDb.checkDatabaseHealth(),
      policyDb.checkDatabaseHealth(),
      modelDb.checkDatabaseHealth(),
      auditDb.checkHealth()
    ]);

    const checks = {
      identityDb: identityHealth.isHealthy,
      gatewayDb: gatewayPg,
      redis: redisOk,
      privacyDb: privacyPg,
      policyDb: policyPg,
      modelDb: modelPg,
      auditMongo: mongoHealth.status === 'CONNECTED'
    };

    const allHealthy = Object.values(checks).every(Boolean);
    res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? 'UP' : 'DEGRADED',
      timestamp: new Date().toISOString(),
      checks
    });
  } catch (err) {
    res.status(503).json({
      status: 'DOWN',
      timestamp: new Date().toISOString(),
      error: err.message
    });
  }
});

// Mount all six microservice Express apps under their logical route prefixes
rootApp.use('/api/identity', identityApp);
rootApp.use('/api/gateway', gatewayApp);
rootApp.use('/api/privacy', privacyApp);
rootApp.use('/api/policy', policyApp);
rootApp.use('/api/model', modelApp);
rootApp.use('/api/audit', auditApp);

// Root 404 fallback for unmatched prefixes
rootApp.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route '${req.method} ${req.originalUrl}' not found on unified gateway.`
    }
  });
});

let httpServer = null;
let isShuttingDown = false;

async function startUnifiedServer() {
  // 1. Initialize Redis and wait briefly for readiness before accepting requests
  await gatewayRedis.waitForRedisReady(5000);

  // 2. Connect MongoDB & ensure Security Audit indexes before listening
  await auditDb.connect();
  await auditEventRepository.initIndexes();

  // 3. Start single HTTP listener on Render's dynamic PORT
  return new Promise((resolve) => {
    httpServer = rootApp.listen(PORT, '0.0.0.0', () => {
      logger.info(
        {
          port: PORT,
          nodeEnv: process.env.NODE_ENV || 'development',
          mountedPrefixes: ['/api/identity', '/api/gateway', '/api/privacy', '/api/policy', '/api/model', '/api/audit']
        },
        `AegisAI Unified Single-Process Gateway listening on port ${PORT}`
      );
      resolve(httpServer);
    });
  });
}

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, 'Received termination signal; initiating unified graceful shutdown...');

  const forceTimer = setTimeout(() => {
    logger.error('Graceful shutdown timeout exceeded; forcing process exit.');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  const closeHttp = () =>
    new Promise((resolve) => {
      if (!httpServer) return resolve();
      httpServer.close(() => resolve());
    });

  try {
    await closeHttp();
    await Promise.all([
      identityDb.disconnectDatabase(),
      gatewayDb.disconnectDatabase(),
      gatewayRedis.disconnectRedis(),
      privacyDb.disconnectDatabase(),
      policyDb.disconnectDatabase(),
      modelDb.disconnectDatabase(),
      auditDb.disconnect()
    ]);
    clearTimeout(forceTimer);
    logger.info('Unified graceful shutdown completed cleanly.');
    process.exit(0);
  } catch (err) {
    logger.error({ err: err.message }, 'Error during unified graceful shutdown');
    process.exit(1);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

if (require.main === module) {
  startUnifiedServer().catch((err) => {
    logger.error({ err: err.message }, 'Fatal error starting unified AegisAI server');
    process.exit(1);
  });
}

module.exports = {
  rootApp,
  startUnifiedServer,
  gracefulShutdown
};
