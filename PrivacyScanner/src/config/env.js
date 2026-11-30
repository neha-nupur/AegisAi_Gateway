// Environment Configuration and Validation for Privacy Scanner Microservice

const dotenv = require('dotenv');

dotenv.config();

if (!process.env.PRIVACY_DATABASE_URL) {
  process.env.PRIVACY_DATABASE_URL = 'postgresql://aegis_privacy_user:CHANGE_ME@localhost:5432/aegis_privacy?schema=public';
}

// Resolve JWT secret with strict enforcement outside test environment
const _rawPrivacyJwt =
  process.env.PRIVACY_JWT_SECRET ||
  process.env.JWT_SECRET ||
  process.env.JWT_ACCESS_SECRET;

const _isTest = process.env.NODE_ENV === 'test';

if (!_rawPrivacyJwt && !_isTest) {
  throw new Error(
    '[PrivacyScanner] JWT secret is not configured. Set JWT_SECRET (or PRIVACY_JWT_SECRET) in your environment. ' +
    'See .env.example for setup instructions.'
  );
}

const env = {
  port: parseInt(process.env.PRIVACY_PORT || '3002', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: _isTest,

  // Dedicated Database
  databaseUrl: process.env.PRIVACY_DATABASE_URL,

  // Authentication & Internal Security
  privacyJwtSecret: _rawPrivacyJwt || 'test_jwt_access_secret_minimum_32_characters_long_12345',
  privacyJwtIssuer: process.env.PRIVACY_JWT_ISSUER || 'aegis-identity-service',
  privacyJwtAudience: process.env.PRIVACY_JWT_AUDIENCE || 'aegis-gateway',
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || (
    _isTest ? 'test_internal_service_key_dev_only' : (() => {
      throw new Error(
        '[PrivacyScanner] INTERNAL_SERVICE_KEY is not configured. Set it in your environment. See .env.example.'
      );
    })()
  ),

  // Downstream Identity Service (optional verification fallback)
  identityServiceUrl: (process.env.IDENTITY_SERVICE_URL || 'http://localhost:3000').replace(/\/$/, ''),

  // Scanner Protection & Content Limits
  maxRequestBodyBytes: parseInt(process.env.MAX_REQUEST_BODY_BYTES || '1048576', 10), // 1MB default
  maxContentLength: parseInt(process.env.MAX_CONTENT_LENGTH || '50000', 10), // 50k chars per message
  maxScanItems: parseInt(process.env.MAX_SCAN_ITEMS || '100', 10), // 100 messages max
  scanTimeoutMs: parseInt(process.env.SCAN_TIMEOUT_MS || '5000', 10),

  // Default Scanner Rules
  defaultMode: process.env.PRIVACY_DEFAULT_MODE || 'MASK',
  rulesetVersion: process.env.PRIVACY_RULESET_VERSION || '1.0.0',

  // Logging & CORS
  logLevel: process.env.LOG_LEVEL || 'info',
  corsOrigins: process.env.CORS_ORIGINS || 'http://localhost:5173'
};

if (env.isProduction) {
  if (!process.env.PRIVACY_DATABASE_URL) {
    throw new Error('PRIVACY_DATABASE_URL is required in production mode.');
  }
  if (!process.env.PRIVACY_JWT_SECRET && !process.env.INTERNAL_SERVICE_KEY) {
    throw new Error('PRIVACY_JWT_SECRET or INTERNAL_SERVICE_KEY is required in production mode.');
  }
  if (!process.env.CORS_ORIGINS || process.env.CORS_ORIGINS.trim() === '*') {
    throw new Error('CORS_ORIGINS must be explicitly configured in production mode (wildcard * is not allowed).');
  }
}

module.exports = { env };
