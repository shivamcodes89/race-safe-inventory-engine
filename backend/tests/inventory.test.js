jest.mock('../src/config/database', () => ({
  checkDatabase: jest.fn(),
  pool: {
    connect: jest.fn(),
    query: jest.fn(),
  },
}));

const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../app');
const { env } = require('../src/config/env');
const { pool } = require('../src/config/database');

const app = createApp({
  database: async () => {},
  redis: async () => {},
});
const adminToken = jwt.sign(
  { role: 'admin' },
  env.JWT_SECRET,
  { subject: '00000000-0000-4000-8000-000000000001' },
);
const customerToken = jwt.sign(
  { role: 'customer' },
  env.JWT_SECRET,
  { subject: '00000000-0000-4000-8000-000000000002' },
);
const productId = '00000000-0000-4000-8000-000000000003';

beforeEach(() => {
  pool.connect.mockReset();
  pool.query.mockReset();
});

describe('inventory adjustments', () => {
  test('allows only administrators to submit valid, non-zero adjustments', async () => {
    await request(app)
      .post(`/api/inventory/${productId}/adjustments`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ delta: 4, reason: 'Receiving shipment' })
      .expect(403);

    await request(app)
      .post(`/api/inventory/${productId}/adjustments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: 0, reason: 'Receiving shipment' })
      .expect(400);

    expect(pool.connect).not.toHaveBeenCalled();
  });

  test('records an adjustment in the same transaction as the stock update', async () => {
    const client = {
      query: jest.fn(async (sql) => {
        if (sql === 'BEGIN' || sql === 'COMMIT') {
          return { rows: [] };
        }
        if (sql.includes('FROM inventory') && sql.includes('FOR UPDATE')) {
          return {
            rows: [{
              product_id: productId,
              quantity_on_hand: '5',
              quantity_reserved: '2',
            }],
          };
        }
        if (sql.includes('UPDATE inventory')) {
          return {
            rows: [{
              product_id: productId,
              quantity_on_hand: '8',
              quantity_reserved: '2',
            }],
          };
        }
        if (sql.includes('INSERT INTO stock_movements')) {
          return {
            rows: [{
              id: '00000000-0000-4000-8000-000000000004',
              product_id: productId,
              delta: '3',
              quantity_before: '5',
              quantity_after: '8',
              reason: 'Receiving shipment',
              adjusted_by: '00000000-0000-4000-8000-000000000001',
              created_at: '2026-01-01T00:00:00.000Z',
            }],
          };
        }
        throw new Error(`Unexpected SQL in inventory test: ${sql}`);
      }),
      release: jest.fn(),
    };
    pool.connect.mockResolvedValue(client);

    const response = await request(app)
      .post(`/api/inventory/${productId}/adjustments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: 3, reason: ' Receiving shipment ' })
      .expect(201);

    expect(response.body.inventory).toMatchObject({
      quantityOnHand: '8',
      quantityReserved: '2',
      availableQuantity: '6',
    });
    expect(response.body.movement).toMatchObject({
      delta: '3',
      quantityBefore: '5',
      quantityAfter: '8',
      reason: 'Receiving shipment',
    });
    expect(client.query.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      expect.stringContaining('FOR UPDATE'),
      expect.stringContaining('UPDATE inventory'),
      expect.stringContaining('INSERT INTO stock_movements'),
      'COMMIT',
    ]);
  });

  test('rolls back an adjustment that would consume reserved stock', async () => {
    const client = {
      query: jest.fn(async (sql) => {
        if (sql === 'BEGIN' || sql === 'ROLLBACK') {
          return { rows: [] };
        }
        if (sql.includes('FROM inventory') && sql.includes('FOR UPDATE')) {
          return {
            rows: [{
              product_id: productId,
              quantity_on_hand: '5',
              quantity_reserved: '2',
            }],
          };
        }
        throw new Error(`Unexpected SQL in inventory test: ${sql}`);
      }),
      release: jest.fn(),
    };
    pool.connect.mockResolvedValue(client);

    const response = await request(app)
      .post(`/api/inventory/${productId}/adjustments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ delta: -4, reason: 'Correcting count' })
      .expect(409);

    expect(response.body.error.message).toMatch(/reserved stock/);
    expect(client.query).toHaveBeenCalledWith('ROLLBACK');
    expect(client.query.mock.calls.some(([sql]) => sql.includes('UPDATE inventory')))
      .toBe(false);
  });

  test('returns exact available stock and paginated movement history to admins', async () => {
    pool.query
      .mockResolvedValueOnce({
        rows: [{
          product_id: productId,
          quantity_on_hand: '10',
          quantity_reserved: '4',
          updated_at: '2026-01-01T00:00:00.000Z',
        }],
      })
      .mockResolvedValueOnce({ rows: [{ id: productId }] })
      .mockResolvedValueOnce({
        rows: [{
          id: '00000000-0000-4000-8000-000000000004',
          product_id: productId,
          delta: '-2',
          quantity_before: '12',
          quantity_after: '10',
          reason: 'Damaged goods',
          adjusted_by: '00000000-0000-4000-8000-000000000001',
          created_at: '2026-01-01T00:00:00.000Z',
        }],
      });

    const stock = await request(app)
      .get(`/api/inventory/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const history = await request(app)
      .get(`/api/inventory/${productId}/movements?limit=10&offset=5`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(stock.body.inventory.availableQuantity).toBe('6');
    expect(history.body).toMatchObject({
      limit: 10,
      offset: 5,
      movements: [{ delta: '-2', quantityBefore: '12', quantityAfter: '10' }],
    });
    expect(pool.query.mock.calls[2][1]).toEqual([productId, 10, 5]);
  });
});
