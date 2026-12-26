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

beforeEach(() => {
  pool.connect.mockReset();
  pool.query.mockReset();
});

describe('product catalogue and administration', () => {
  test('lists active products with available stock', async () => {
    pool.query.mockResolvedValue({
      rows: [{
        id: '00000000-0000-4000-8000-000000000003',
        sku: 'MUG-01',
        name: 'Travel Mug',
        description: 'Insulated steel mug',
        price: '19.95',
        is_active: true,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
        quantity_on_hand: '8',
        quantity_reserved: '3',
        available_quantity: '5',
      }],
    });

    const response = await request(app).get('/api/products').expect(200);

    expect(response.body.products[0]).toMatchObject({
      sku: 'MUG-01',
      price: '19.95',
      inventory: {
        availableQuantity: '5',
      },
    });
    expect(pool.query.mock.calls[0][0]).toContain('p.is_active = TRUE');
  });

  test('rejects customer product writes and invalid product fields', async () => {
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ sku: 'new-1', name: 'New item', price: 2 })
      .expect(403);

    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ sku: 'new-1', name: 'New item', price: -1 })
      .expect(400);

    expect(pool.connect).not.toHaveBeenCalled();
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('creates a product and its initial inventory atomically', async () => {
    const productId = '00000000-0000-4000-8000-000000000003';
    const product = {
      id: productId,
      sku: 'MUG-01',
      name: 'Travel Mug',
      description: '',
      price: '19.95',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    };
    const client = {
      query: jest.fn(async (sql) => {
        if (sql === 'BEGIN' || sql === 'COMMIT') {
          return { rows: [] };
        }
        if (sql.includes('INSERT INTO products')) {
          return { rows: [product] };
        }
        if (sql.includes('INSERT INTO inventory')) {
          return {
            rows: [{
              product_id: productId,
              quantity_on_hand: '0',
              quantity_reserved: '0',
            }],
          };
        }
        throw new Error(`Unexpected SQL in product test: ${sql}`);
      }),
      release: jest.fn(),
    };
    pool.connect.mockResolvedValue(client);

    const response = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ sku: ' mug-01 ', name: ' Travel Mug ', price: 19.95 })
      .expect(201);

    expect(response.body.product).toMatchObject({
      sku: 'MUG-01',
      name: 'Travel Mug',
      inventory: {
        availableQuantity: '0',
      },
    });
    expect(client.query.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN',
      expect.stringContaining('INSERT INTO products'),
      expect.stringContaining('INSERT INTO inventory'),
      'COMMIT',
    ]);
    expect(client.release).toHaveBeenCalled();
  });

  test('updates active product details and disables products without deleting them', async () => {
    const productId = '00000000-0000-4000-8000-000000000003';
    const row = {
      id: productId,
      sku: 'MUG-01',
      name: 'Updated Mug',
      description: 'Updated description',
      price: '19.95',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-02T00:00:00.000Z',
      quantity_on_hand: '8',
      quantity_reserved: '3',
      available_quantity: '5',
    };
    pool.query
      .mockResolvedValueOnce({ rows: [row] })
      .mockResolvedValueOnce({ rows: [{ ...row, is_active: false }] });

    const updated = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Mug', description: 'Updated description' })
      .expect(200);
    const disabled = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(updated.body.product).toMatchObject({
      name: 'Updated Mug',
      inventory: { availableQuantity: '5' },
    });
    expect(disabled.body.product.isActive).toBe(false);
    expect(pool.query.mock.calls[0][0]).toContain('WITH updated AS');
    expect(pool.query.mock.calls[1][0]).toContain('SET is_active = FALSE');
  });
});
