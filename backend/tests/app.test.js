const request = require('supertest');
const { createApp } = require('../app');

describe('health endpoints', () => {
  test('liveness does not depend on external services', async () => {
    const app = createApp({
      database: () => Promise.reject(new Error('database unavailable')),
      redis: () => Promise.reject(new Error('redis unavailable')),
    });

    await request(app)
      .get('/health/live')
      .expect(200, { status: 'ok' });
  });

  test('readiness succeeds when every dependency check succeeds', async () => {
    const app = createApp({
      database: async () => {},
      redis: async () => {},
    });

    await request(app)
      .get('/health/ready')
      .expect(200, {
        status: 'ok',
        checks: { database: 'ok', redis: 'ok' },
      });
  });

  test('readiness returns 503 and does not expose dependency errors', async () => {
    const app = createApp({
      database: async () => {},
      redis: () => Promise.reject(new Error('redis password must not be exposed')),
    });

    const response = await request(app).get('/health/ready').expect(503);

    expect(response.body).toEqual({
      status: 'not_ready',
      checks: { database: 'ok', redis: 'unavailable' },
    });
    expect(JSON.stringify(response.body)).not.toContain('password');
  });

  test('readiness identifies PostgreSQL as unavailable', async () => {
    const app = createApp({
      database: () => Promise.reject(new Error('connection refused')),
      redis: async () => {},
    });

    await request(app)
      .get('/health/ready')
      .expect(503, {
        status: 'not_ready',
        checks: { database: 'unavailable', redis: 'ok' },
      });
  });
});

describe('HTTP error responses', () => {
  test('returns a consistent not-found response with a request ID', async () => {
    const app = createApp({
      database: async () => {},
      redis: async () => {},
    });

    const response = await request(app).get('/missing').expect(404);

    expect(response.body.error).toMatchObject({
      code: 'request_error',
      message: 'Route not found',
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });
});
