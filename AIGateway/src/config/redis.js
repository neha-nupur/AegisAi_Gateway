// Redis Client and Coordination Store with In-Memory Resilience Fallback

const Redis = require('ioredis');
const { env } = require('./env');
const { logger } = require('../utils/logger');

class InMemoryFallbackStore {
  constructor(keyPrefix = env.redisKeyPrefix) {
    this.keyPrefix = (keyPrefix || '').trim();
    this.store = new Map();
    this.ttls = new Map();
  }

  _prefixKey(key) {
    return this.keyPrefix ? `${this.keyPrefix}${key}` : key;
  }

  _cleanExpired() {
    const now = Date.now();
    for (const [key, expireAt] of this.ttls.entries()) {
      if (expireAt <= now) {
        this.store.delete(key);
        this.ttls.delete(key);
      }
    }
  }

  async get(key) {
    this._cleanExpired();
    return this.store.get(this._prefixKey(key)) || null;
  }

  async set(key, value, mode, duration) {
    this._cleanExpired();
    const prefixed = this._prefixKey(key);
    this.store.set(prefixed, value);
    if (mode === 'EX' && typeof duration === 'number') {
      this.ttls.set(prefixed, Date.now() + duration * 1000);
    }
    return 'OK';
  }

  async setnx(key, value) {
    this._cleanExpired();
    const prefixed = this._prefixKey(key);
    if (this.store.has(prefixed)) {
      return 0;
    }
    this.store.set(prefixed, value);
    return 1;
  }

  async incr(key) {
    this._cleanExpired();
    const prefixed = this._prefixKey(key);
    const current = parseInt(this.store.get(prefixed) || '0', 10);
    const next = current + 1;
    this.store.set(prefixed, String(next));
    return next;
  }

  async expire(key, seconds) {
    this._cleanExpired();
    const prefixed = this._prefixKey(key);
    if (this.store.has(prefixed)) {
      this.ttls.set(prefixed, Date.now() + seconds * 1000);
      return 1;
    }
    return 0;
  }

  async del(key) {
    const prefixed = this._prefixKey(key);
    this.ttls.delete(prefixed);
    const existed = this.store.delete(prefixed);
    return existed ? 1 : 0;
  }

  async ping() {
    return 'PONG';
  }
}

let redisClient = null;
let isConnected = false;
let connectPromise = null;
const fallbackStore = new InMemoryFallbackStore();

function parseRedisEndpoint(redisUrl = env.redisUrl) {
  const raw = (redisUrl || '').trim();
  let hostname = '';
  try {
    if (raw) {
      hostname = new URL(raw).hostname || '';
    }
  } catch {
    hostname = '';
  }

  const isRediss = raw.startsWith('rediss://');
  const isUpstash = hostname.endsWith('.upstash.io');
  const useTls = isRediss || isUpstash || process.env.REDIS_TLS === 'true';

  return { hostname, useTls };
}

function buildRedisOptions(keyPrefix = env.redisKeyPrefix, redisUrl = env.redisUrl) {
  const normalizedPrefix = (keyPrefix || '').trim();
  const { hostname, useTls } = parseRedisEndpoint(redisUrl);

  const options = {
    maxRetriesPerRequest: 3,
    connectTimeout: 10000,
    keepAlive: 15000,
    enableReadyCheck: true,
    enableOfflineQueue: true,
    lazyConnect: true,
    retryStrategy(times) {
      if (env.isTest) {
        if (times > 2) return null;
        return Math.min(times * 50, 200);
      }
      return Math.min(times * 250, 5000);
    }
  };

  if (useTls) {
    options.tls = {
      rejectUnauthorized: process.env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false',
      ...(hostname ? { servername: hostname } : {})
    };
  }

  if (normalizedPrefix) {
    options.keyPrefix = normalizedPrefix;
  }

  return options;
}

function initRedisClient() {
  if (redisClient && redisClient.status !== 'end') {
    return redisClient;
  }

  const { hostname, useTls } = parseRedisEndpoint(env.redisUrl);

  try {
    redisClient = new Redis(env.redisUrl, buildRedisOptions());

    redisClient.on('connect', () => {
      if (!env.isTest) {
        logger.info({ host: hostname || 'localhost', tls: useTls }, 'Redis socket connected');
      }
    });

    redisClient.on('ready', () => {
      isConnected = true;
      if (!env.isTest) {
        logger.info({ host: hostname || 'localhost', tls: useTls }, 'Redis client ready');
      }
    });

    redisClient.on('reconnecting', (delayMs) => {
      isConnected = false;
      if (!env.isTest) {
        logger.warn({ host: hostname || 'localhost', delayMs }, 'Redis client reconnecting');
      }
    });

    redisClient.on('close', () => {
      isConnected = false;
    });

    redisClient.on('end', () => {
      isConnected = false;
    });

    redisClient.on('error', (err) => {
      isConnected = false;
      if (!env.isTest) {
        logger.warn(
          { host: hostname || 'localhost', tls: useTls, err: err.message },
          'Redis connection error'
        );
      }
    });

    // Initiate connection once; ioredis handles automatic reconnection
    connectPromise = redisClient.connect().catch((err) => {
      isConnected = false;
      if (!env.isTest) {
        logger.warn(
          { host: hostname || 'localhost', tls: useTls, err: err.message },
          'Initial Redis connection failed; background reconnect active'
        );
      }
    });
  } catch (err) {
    isConnected = false;
    redisClient = null;
    connectPromise = null;
    logger.warn({ err: err.message }, 'Failed to instantiate Redis client; fallback active');
  }

  return redisClient;
}

/**
 * Waits for the Redis client to reach 'ready' state up to timeoutMs.
 * Never throws; returns boolean readiness so startup can log diagnostics safely.
 */
async function waitForRedisReady(timeoutMs = 10000) {
  const client = initRedisClient();
  if (!client) return false;
  if (client.status === 'ready') {
    isConnected = true;
    return true;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      client.removeListener('ready', onReady);
      client.removeListener('end', onEnd);
      resolve(ok);
    };

    const onReady = () => {
      isConnected = true;
      finish(true);
    };
    const onEnd = () => finish(false);

    const timer = setTimeout(() => {
      if (!env.isTest) {
        logger.warn(
          { status: client.status, timeoutMs },
          'Timed out waiting for Redis readiness during startup'
        );
      }
      finish(client.status === 'ready');
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    client.once('ready', onReady);
    client.once('end', onEnd);

    if (connectPromise) {
      connectPromise.catch(() => {});
    }
  });
}

/**
 * Returns the active Redis client (including during brief reconnects in production),
 * or the in-memory fallback store in non-production / when client is ended.
 */
function getRedisStore() {
  if (redisClient && (redisClient.status === 'ready' || (isConnected && redisClient.status !== 'end') || (env.isProduction && redisClient.status !== 'end'))) {
    return redisClient;
  }
  return fallbackStore;
}

/**
 * Checks real Redis connectivity via PING in production; allows fallback in dev/test.
 * @returns {Promise<boolean>}
 */
async function checkRedisHealth() {
  try {
    if (redisClient && redisClient.status === 'ready') {
      let timer;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Redis PING timeout')), 2500);
        if (typeof timer.unref === 'function') timer.unref();
      });
      try {
        const res = await Promise.race([redisClient.ping(), timeoutPromise]);
        clearTimeout(timer);
        return res === 'PONG';
      } catch (pingErr) {
        clearTimeout(timer);
        if (!env.isTest) {
          logger.warn({ err: pingErr.message }, 'Redis PING health check failed');
        }
        return false;
      }
    }

    if (env.isProduction) {
      logger.warn(
        { status: redisClient ? redisClient.status : 'uninitialized' },
        'Redis health check failed: client is not ready'
      );
      return false;
    }

    // In dev / test without an active Redis server, in-memory store is healthy
    return true;
  } catch (err) {
    if (!env.isTest) {
      logger.warn({ err: err.message }, 'Redis health check error');
    }
    return false;
  }
}

/**
 * Cleanly disconnects Redis.
 */
async function disconnectRedis() {
  if (redisClient) {
    const client = redisClient;
    redisClient = null;
    isConnected = false;
    connectPromise = null;
    try {
      await client.quit();
    } catch {
      client.disconnect();
    }
  }
}

module.exports = {
  initRedisClient,
  waitForRedisReady,
  getRedisStore,
  checkRedisHealth,
  disconnectRedis,
  buildRedisOptions,
  parseRedisEndpoint,
  InMemoryFallbackStore
};
