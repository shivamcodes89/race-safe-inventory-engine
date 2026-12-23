jest.mock('../src/config/database', () => ({
  checkDatabase: jest.fn(),
  pool: { query: jest.fn() },
}));

const request = require('supertest');
const bcrypt = require('bcrypt');
const { createApp } = require('../app');
const { pool } = require('../src/config/database');

const app = createApp({
  database: async () => {},
  redis: async () => {},
});
const users = new Map();
let nextId = 1;

beforeEach(() => {
  users.clear();
  nextId = 1;
  pool.query.mockReset();
  pool.query.mockImplementation(async (sql, values) => {
    if (sql.includes('INSERT INTO users')) {
      const [email, passwordHash, role] = values;
      if (users.has(email.toLowerCase())) {
        const error = new Error('duplicate key');
        error.code = '23505';
        throw error;
      }

      const user = {
        id: `user-${nextId++}`,
        email,
        password_hash: passwordHash,
        role,
        created_at: new Date().toISOString(),
      };
      users.set(email.toLowerCase(), user);
      return {
        rows: [{
          id: user.id,
          email: user.email,
          role: user.role,
          created_at: user.created_at,
        }],
      };
    }

    if (sql.includes('FROM users')) {
      const user = users.get(values[0].toLowerCase());
      return { rows: user ? [user] : [] };
    }

    throw new Error(`Unexpected SQL in auth test: ${sql}`);
  });
});

describe('authentication and authorization', () => {
  test('registers customers with a hashed password and rejects role escalation', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'Customer@Example.com',
        password: 'correct horse battery',
        role: 'admin',
      })
      .expect(400);

    expect(response.body.error.message).toBe('Invalid email or password format');
    expect(users.size).toBe(0);

    const registered = await request(app)
      .post('/api/auth/register')
      .send({ email: 'Customer@Example.com', password: 'correct horse battery' })
      .expect(201);

    expect(registered.body.user).toMatchObject({
      email: 'customer@example.com',
      role: 'customer',
    });
    expect(registered.body.user.password_hash).toBeUndefined();
    expect(
      await bcrypt.compare(
        'correct horse battery',
        users.get('customer@example.com').password_hash,
      ),
    ).toBe(true);
  });

  test('logs in with normalized email and rejects incorrect credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'customer@example.com', password: 'correct horse battery' })
      .expect(201);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'CUSTOMER@example.com', password: 'correct horse battery' })
      .expect(200);

    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.role).toBe('customer');

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'wrong password' })
      .expect(401);
  });

  test('requires a valid bearer token and rejects customer access to admin actions', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ email: 'customer@example.com', password: 'correct horse battery' })
      .expect(201);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'correct horse battery' })
      .expect(200);

    await request(app).get('/api/auth/me').expect(401);
    await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    await request(app)
      .post('/api/auth/admins')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ email: 'admin@example.com', password: 'strong admin password' })
      .expect(403);

    expect(registration.body.user.role).toBe('customer');
    expect(users.has('admin@example.com')).toBe(false);
  });

  test('allows an authenticated administrator to create another administrator', async () => {
    const adminHash = await bcrypt.hash('strong admin password', 4);
    users.set('admin@example.com', {
      id: 'admin-1',
      email: 'admin@example.com',
      password_hash: adminHash,
      role: 'admin',
    });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'strong admin password' })
      .expect(200);

    const created = await request(app)
      .post('/api/auth/admins')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ email: 'second-admin@example.com', password: 'another strong password' })
      .expect(201);

    expect(created.body.user).toMatchObject({
      email: 'second-admin@example.com',
      role: 'admin',
    });
    expect(created.body.user.password_hash).toBeUndefined();
  });
});
