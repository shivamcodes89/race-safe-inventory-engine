const { validateEnv } = require('../src/config/env');

describe('environment configuration', () => {
  test('provides local development defaults', () => {
    expect(validateEnv({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      CORS_ORIGIN: 'http://localhost:5173',
    });
  });

  test('rejects invalid ports and service URLs with field names', () => {
    expect(() =>
      validateEnv({
        PORT: '70000',
        DATABASE_URL: 'not-a-url',
      }),
    ).toThrow(/PORT.*DATABASE_URL/);
  });

  test('rejects the local development JWT secret in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'local-development-only-secret-change-before-deploy',
      }),
    ).toThrow(/JWT_SECRET must be set in production/);
  });
});
