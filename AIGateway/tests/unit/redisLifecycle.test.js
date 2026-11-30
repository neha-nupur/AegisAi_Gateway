// Unit Tests: Production Redis Connection Lifecycle, TLS, Retry, Health & Shutdown

const { EventEmitter } = require('events');

function createMockRedisClient({ initialStatus = 'wait', pingResult = 'PONG', pingError = null } = {}) {
  const emitter = new EventEmitter();
  emitter.status = initialStatus;
  emitter.connect = jest.fn(async () => {
    emitter.status = 'ready';
    emitter.emit('connect');
    emitter.emit('ready');
  });
  emitter.ping = jest.fn(async () => {
    if (pingError) throw pingError;
    return pingResult;
  });
  emitter.quit = jest.fn(async () => {
    emitter.status = 'end';
    emitter.emit('end');
    return 'OK';
  });
  emitter.disconnect = jest.fn(() => {
    emitter.status = 'end';
    emitter.emit('end');
  });
  return emitter;
}

describe('Redis Production Lifecycle', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.resetModules();
    jest.dontMock('ioredis');
  });

  it('configures TLS with SNI for rediss:// and .upstash.io URLs', () => {
    const { buildRedisOptions } = require('../../src/config/redis');

    const redissOpts = buildRedisOptions('aegisai:microservices:', 'rediss://default:tok@example-123.upstash.io:6379');
    expect(redissOpts.tls).toEqual({ rejectUnauthorized: true, servername: 'example-123.upstash.io' });
    expect(redissOpts.keyPrefix).toBe('aegisai:microservices:');
    expect(redissOpts.maxRetriesPerRequest).toBeGreaterThanOrEqual(3);
    expect(redissOpts.connectTimeout).toBeGreaterThanOrEqual(10000);

    const localOpts = buildRedisOptions('', 'redis://localhost:6379');
    expect(localOpts.tls).toBeUndefined();
  });

  it('keeps retrying transient failures in production instead of permanently stopping after 2 attempts', () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.example.com';
    process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    jest.resetModules();

    const { buildRedisOptions } = require('../../src/config/redis');
    const opts = buildRedisOptions();
    expect(opts.retryStrategy(1)).toBe(250);
    expect(opts.retryStrategy(3)).toBe(750);
    expect(opts.retryStrategy(10)).toBe(2500);
    expect(opts.retryStrategy(50)).toBe(5000);
  });

  it('prevents duplicate Redis initialization and awaits readiness cleanly', async () => {
    const mockClient = createMockRedisClient();
    const mockConstructor = jest.fn(() => mockClient);
    jest.doMock('ioredis', () => mockConstructor);

    const redisMod = require('../../src/config/redis');
    const c1 = redisMod.initRedisClient();
    const c2 = redisMod.initRedisClient();
    const ready = await redisMod.waitForRedisReady(1000);

    expect(c1).toBe(c2);
    expect(mockConstructor).toHaveBeenCalledTimes(1);
    expect(ready).toBe(true);
    expect(await redisMod.checkRedisHealth()).toBe(true);
    expect(mockClient.ping).toHaveBeenCalledTimes(1);
  });

  it('recovers from transient connection interruption without permanent fallback', async () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.example.com';
    process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    jest.resetModules();

    const mockClient = createMockRedisClient();
    jest.doMock('ioredis', () => jest.fn(() => mockClient));

    const redisMod = require('../../src/config/redis');
    await redisMod.waitForRedisReady(1000);
    expect(await redisMod.checkRedisHealth()).toBe(true);

    // Simulate transient drop & reconnect
    mockClient.status = 'reconnecting';
    mockClient.emit('reconnecting', 250);
    mockClient.emit('error', new Error('Connection reset'));
    expect(await redisMod.checkRedisHealth()).toBe(false);
    // Still uses the Redis client (not InMemoryFallbackStore) during reconnect
    expect(redisMod.getRedisStore()).toBe(mockClient);

    // Simulate recovery
    mockClient.status = 'ready';
    mockClient.emit('ready');
    expect(await redisMod.checkRedisHealth()).toBe(true);
    expect(redisMod.getRedisStore()).toBe(mockClient);
  });

  it('reports unhealthy in production when PING fails or client is not ready', async () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGINS = 'https://app.example.com';
    process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
    jest.resetModules();

    const mockClient = createMockRedisClient({ pingError: new Error('ECONNRESET') });
    jest.doMock('ioredis', () => jest.fn(() => mockClient));

    const redisMod = require('../../src/config/redis');
    expect(await redisMod.checkRedisHealth()).toBe(false);

    await redisMod.waitForRedisReady(1000);
    expect(await redisMod.checkRedisHealth()).toBe(false);
  });

  it('uses in-memory fallback in development when Redis is not connected', async () => {
    process.env.NODE_ENV = 'development';
    jest.resetModules();

    const { getRedisStore, checkRedisHealth, InMemoryFallbackStore } = require('../../src/config/redis');
    expect(getRedisStore()).toBeInstanceOf(InMemoryFallbackStore);
    expect(await checkRedisHealth()).toBe(true);
  });

  it('disconnects cleanly during graceful shutdown', async () => {
    const mockClient = createMockRedisClient();
    jest.doMock('ioredis', () => jest.fn(() => mockClient));

    const redisMod = require('../../src/config/redis');
    await redisMod.waitForRedisReady(1000);
    await redisMod.disconnectRedis();

    expect(mockClient.quit).toHaveBeenCalledTimes(1);
    expect(mockClient.status).toBe('end');
  });
});
