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
const fallbackStore = new InMemoryFallbackStore();

function buildRedisOptions(keyPrefix = env.redisKeyPrefix) {
  const normalizedPrefix = (keyPrefix || '').trim();
  const options = {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    lazyConnect: true,
    retryStrategy(times) {
      if (times > 2) {
        return null; // Stop retrying and allow fallback
      }
      return Math.min(times * 200, 1000);
    }
  };

  if (normalizedPrefix) {
    options.keyPrefix = normalizedPrefix;
  }

  return options;
}

function initRedisClient() {
  if (redisClient) {
    return redisClient;
  }

  try {
    redisClient = new Redis(env.redisUrl, buildRedisOptions());

    redisClient.on('connect', () => {
      isConnected = true;
      logger.info('Connected to Redis server');
    });

    redisClient.on('error', (err) => {
      isConnected = false;
      if (!env.isTest) {
        logger.warn({ err: err.message }, 'Redis error, utilizing in-memory fallback store');
      }
    });

    // Attempt initial connect without throwing
    redisClient.connect().catch((err) => {
      isConnected = false;
      if (!env.isTest) {
        logger.warn({ err: err.message }, 'Initial Redis connection failed; falling back to in-memory store');
      }
    });
  } catch (err) {
    isConnected = false;
    logger.warn({ err: err.message }, 'Failed to instantiate Redis client; fallback active');
  }

  return redisClient;
}

/**
 * Returns either the active Redis client or the resilient in-memory fallback store.
 */
function getRedisStore() {
  if (isConnected && redisClient) {
    return redisClient;
  }
  return fallbackStore;
}

/**
 * Checks Redis connectivity.
 * @returns {Promise<boolean>}
 */
async function checkRedisHealth() {
  try {
    if (isConnected && redisClient) {
      const res = await redisClient.ping();
      return res === 'PONG';
    }
    // In dev / test, in-memory store is healthy
    return !env.isProduction;
  } catch {
    return false;
  }
}

/**
 * Cleanly disconnects Redis.
 */
async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    isConnected = false;
  }
}

module.exports = {
  initRedisClient,
  getRedisStore,
  checkRedisHealth,
  disconnectRedis,
  buildRedisOptions,
  InMemoryFallbackStore
};
