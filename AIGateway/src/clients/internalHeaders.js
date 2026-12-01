// Shared Internal Service-to-Service Authentication Header Builder

const { env } = require('../config/env');

/**
 * Constructs standard headers for authenticated internal microservice calls.
 * Never logs or exposes the internal service key.
 *
 * @param {string} [correlationId]
 * @param {Record<string, string>} [extraHeaders]
 * @returns {Record<string, string>}
 */
function buildInternalHeaders(correlationId, extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Correlation-Id': correlationId || 'unknown',
    ...extraHeaders
  };

  if (env.internalServiceKey) {
    headers['X-Internal-Service-Key'] = env.internalServiceKey;
  }

  return headers;
}

module.exports = { buildInternalHeaders };
