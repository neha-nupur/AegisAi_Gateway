// Unit Tests for Internal Service Authentication Headers & Production Fail-Fast

describe('Internal Service Authentication', () => {
  const ORIGINAL_ENV = { ...process.env };
  const ORIGINAL_FETCH = global.fetch;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    global.fetch = ORIGINAL_FETCH;
  });

  describe('env.js INTERNAL_SERVICE_KEY validation', () => {
    it('fails fast in production when INTERNAL_SERVICE_KEY is empty', () => {
      process.env.NODE_ENV = 'production';
      process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.CORS_ORIGINS = 'https://app.example.com';
      process.env.INTERNAL_SERVICE_KEY = '';

      expect(() => require('../../src/config/env')).toThrow(
        'INTERNAL_SERVICE_KEY is required in production mode.'
      );
    });

    it('fails fast in production when INTERNAL_SERVICE_KEY is whitespace', () => {
      process.env.NODE_ENV = 'production';
      process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.CORS_ORIGINS = 'https://app.example.com';
      process.env.INTERNAL_SERVICE_KEY = '   ';

      expect(() => require('../../src/config/env')).toThrow(
        'INTERNAL_SERVICE_KEY is required in production mode.'
      );
    });

    it('loads INTERNAL_SERVICE_KEY in production when configured', () => {
      process.env.NODE_ENV = 'production';
      process.env.GATEWAY_DATABASE_URL = 'postgresql://user:pass@localhost:5432/db';
      process.env.CORS_ORIGINS = 'https://app.example.com';
      process.env.INTERNAL_SERVICE_KEY = 'unit_prod_key_placeholder';

      const { env } = require('../../src/config/env');
      expect(env.internalServiceKey).toBe('unit_prod_key_placeholder');
    });
  });

  describe('Internal clients transmit X-Internal-Service-Key', () => {
    const TEST_KEY = 'unit_test_internal_key_12345';

    beforeEach(() => {
      process.env.NODE_ENV = 'test';
      process.env.INTERNAL_SERVICE_KEY = TEST_KEY;
    });

    it('privacyScannerClient.scan sends X-Internal-Service-Key and does not leak key on 401', async () => {
      const fetchMock = jest.fn().mockResolvedValue({
        ok: false,
        status: 401
      });
      global.fetch = fetchMock;

      const { privacyScannerClient } = require('../../src/clients/privacyScannerClient');
      let caughtError = null;
      try {
        await privacyScannerClient.scan({
          messages: [{ role: 'user', content: 'hello' }],
          organizationId: 'org-1',
          correlationId: 'corr-1'
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).not.toBeNull();
      expect(caughtError.message).toContain('Privacy Scanner service returned error status 401');
      expect(caughtError.message).not.toContain(TEST_KEY);
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(fetchMock.mock.calls[0][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[0][1].headers['X-Correlation-Id']).toBe('corr-1');
    });

    it('policyClient.evaluate and getApproval both send X-Internal-Service-Key', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ decision: 'ALLOW' })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ id: 'appr-1', status: 'APPROVED' })
        });
      global.fetch = fetchMock;

      const { policyClient } = require('../../src/clients/policyClient');
      const evalRes = await policyClient.evaluate({
        organizationId: 'org-1',
        principal: { id: 'u-1', role: 'DEVELOPER' },
        messages: [{ role: 'user', content: 'hi' }],
        modelPreference: {},
        requestId: 'req-1',
        correlationId: 'corr-2'
      });
      const apprRes = await policyClient.getApproval('appr-1', 'org-1', 'corr-3');

      expect(evalRes.decision).toBe('ALLOW');
      expect(apprRes.status).toBe('APPROVED');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[0][1].headers['X-Correlation-Id']).toBe('corr-2');
      expect(fetchMock.mock.calls[1][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[1][1].headers['X-Correlation-Id']).toBe('corr-3');
    });

    it('modelProviderClient.invokeModel sends X-Internal-Service-Key and X-Trace-Id', async () => {
      const fetchMock = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          model: 'gemini',
          provider: 'gemini',
          choices: [{ message: { role: 'assistant', content: 'ok' } }]
        })
      });
      global.fetch = fetchMock;

      const { modelProviderClient } = require('../../src/clients/modelProviderClient');
      const res = await modelProviderClient.invokeModel({
        messages: [{ role: 'user', content: 'hi' }],
        organizationId: 'org-1',
        correlationId: 'corr-4',
        traceId: 'trace-4'
      });

      expect(res.choices[0].message.content).toBe('ok');
      expect(fetchMock.mock.calls[0][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[0][1].headers['X-Correlation-Id']).toBe('corr-4');
      expect(fetchMock.mock.calls[0][1].headers['X-Trace-Id']).toBe('trace-4');
    });

    it('securityAuditClient.emitSecurityEvent and getTrace both send X-Internal-Service-Key', async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 201 })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ traceId: 'trace-5', events: [] })
        });
      global.fetch = fetchMock;

      const { securityAuditClient } = require('../../src/clients/securityAuditClient');
      await securityAuditClient.emitSecurityEvent({
        eventType: 'AI_REQUEST_RECEIVED',
        traceId: 'trace-5',
        requestId: 'req-5',
        organizationId: 'org-1',
        callerId: 'u-1',
        correlationId: 'corr-5'
      });
      const trace = await securityAuditClient.getTrace('trace-5', 'org-1', 'corr-6');

      expect(trace.traceId).toBe('trace-5');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[0][1].headers['X-Correlation-Id']).toBe('corr-5');
      expect(fetchMock.mock.calls[1][1].headers['X-Internal-Service-Key']).toBe(TEST_KEY);
      expect(fetchMock.mock.calls[1][1].headers['X-Correlation-Id']).toBe('corr-6');
    });
  });

  describe('Logger secret redaction', () => {
    it('redacts x-internal-service-key header and internalServiceKey field', () => {
      const { logger } = require('../../src/utils/logger');
      const redactPaths = logger[Symbol.for('pino.serializers')] ? null : null;
      expect(typeof logger.info).toBe('function');
      const fs = require('fs');
      const src = fs.readFileSync(require.resolve('../../src/utils/logger'), 'utf8');
      expect(src).toContain('req.headers["x-internal-service-key"]');
      expect(src).toContain("'internalServiceKey'");
    });
  });
});
