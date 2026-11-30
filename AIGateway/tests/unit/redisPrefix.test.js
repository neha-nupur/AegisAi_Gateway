// Unit Tests: Configurable Redis Namespace Prefix Isolation

const { buildRedisOptions, InMemoryFallbackStore, checkRedisHealth } = require('../../src/config/redis');
const { RateLimiterService } = require('../../src/services/rateLimiter.service');
const { IdempotencyService } = require('../../src/services/idempotency.service');

describe('Redis Key Prefix Isolation', () => {
  it('omits keyPrefix when REDIS_KEY_PREFIX is unset or empty', () => {
    expect(buildRedisOptions('')).not.toHaveProperty('keyPrefix');
    expect(buildRedisOptions('   ')).not.toHaveProperty('keyPrefix');
    expect(buildRedisOptions(undefined)).not.toHaveProperty('keyPrefix');
  });

  it('sets ioredis keyPrefix when REDIS_KEY_PREFIX is configured', () => {
    const opts = buildRedisOptions('aegisai:microservices:');
    expect(opts.keyPrefix).toBe('aegisai:microservices:');
  });

  it('preserves unprefixed keys in store when no prefix is configured', async () => {
    const store = new InMemoryFallbackStore('');
    const rateLimiter = new RateLimiterService(() => store);
    const idempotency = new IdempotencyService(() => store);

    await rateLimiter.checkRateLimit('organization123', 'user456');
    await idempotency.checkOrReserve({
      organizationId: 'organization123',
      idempotencyKey: 'idem-abc',
      payload: { messages: [{ role: 'user', content: 'hi' }] },
      requestId: 'req-1',
      traceId: 'trace-1'
    });

    const storedKeys = Array.from(store.store.keys());
    expect(storedKeys.some((k) => k.startsWith('aegis:gateway:ratelimit:organization123:user456:'))).toBe(true);
    expect(storedKeys).toContain('aegis:gateway:idempotency:organization123:idem-abc');
  });

  it('applies REDIS_KEY_PREFIX exactly once to rate-limit and idempotency keys', async () => {
    const prefix = 'aegisai:microservices:';
    const store = new InMemoryFallbackStore(prefix);
    const rateLimiter = new RateLimiterService(() => store);
    const idempotency = new IdempotencyService(() => store);

    const rlResult = await rateLimiter.checkRateLimit('organization123', 'user456');
    expect(rlResult.limit).toBe(100);
    expect(rlResult.remaining).toBe(99);

    const idemKey = 'idem-xyz';
    const payload = { messages: [{ role: 'user', content: 'hello' }] };
    const first = await idempotency.checkOrReserve({
      organizationId: 'organization123',
      idempotencyKey: idemKey,
      payload,
      requestId: 'req-1',
      traceId: 'trace-1'
    });
    expect(first.isExisting).toBe(false);

    await idempotency.commitResponse({
      organizationId: 'organization123',
      idempotencyKey: idemKey,
      payload,
      responsePayload: { requestId: 'req-1', status: 'ACCEPTED' }
    });
    const replay = await idempotency.checkOrReserve({
      organizationId: 'organization123',
      idempotencyKey: idemKey,
      payload,
      requestId: 'req-2',
      traceId: 'trace-2'
    });
    expect(replay.isExisting).toBe(true);
    expect(replay.cachedResponse.requestId).toBe('req-1');

    const storedKeys = Array.from(store.store.keys());
    expect(storedKeys.length).toBe(2);
    for (const k of storedKeys) {
      expect(k.startsWith('aegisai:microservices:aegis:gateway:')).toBe(true);
      expect(k.startsWith('aegisai:microservices:aegisai:microservices:')).toBe(false);
    }
    expect(storedKeys.some((k) => k.startsWith('aegisai:microservices:aegis:gateway:ratelimit:organization123:user456:'))).toBe(true);
    expect(storedKeys).toContain('aegisai:microservices:aegis:gateway:idempotency:organization123:idem-xyz');
  });

  it('passes keyPrefix into ioredis constructor when REDIS_KEY_PREFIX is set in env', () => {
    jest.isolateModules(() => {
      const mockRedisConstructor = jest.fn().mockImplementation(() => ({
        on: jest.fn(),
        connect: jest.fn().mockResolvedValue(undefined),
        ping: jest.fn().mockResolvedValue('PONG'),
        quit: jest.fn().mockResolvedValue('OK')
      }));
      jest.doMock('ioredis', () => mockRedisConstructor);

      const prevPrefix = process.env.REDIS_KEY_PREFIX;
      process.env.REDIS_KEY_PREFIX = 'aegisai:microservices:';
      try {
        const { initRedisClient } = require('../../src/config/redis');
        initRedisClient();
        expect(mockRedisConstructor).toHaveBeenCalledTimes(1);
        expect(mockRedisConstructor.mock.calls[0][1].keyPrefix).toBe('aegisai:microservices:');
      } finally {
        if (prevPrefix === undefined) delete process.env.REDIS_KEY_PREFIX;
        else process.env.REDIS_KEY_PREFIX = prevPrefix;
        jest.dontMock('ioredis');
      }
    });
  });

  it('keeps health check operational', async () => {
    const healthy = await checkRedisHealth();
    expect(healthy).toBe(true);
  });
});
