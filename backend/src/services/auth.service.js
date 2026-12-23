const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { env } = require('../config/env');

const SALT_ROUNDS = 12;
const TOKEN_LIFETIME = '1h';

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function createUser({ email, password, role = 'customer' }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, created_at`,
      [email, passwordHash, role],
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === '23505') {
      throw createHttpError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

async function registerCustomer(credentials) {
  return createUser({ ...credentials, role: 'customer' });
}

async function registerAdmin(credentials) {
  return createUser({ ...credentials, role: 'admin' });
}

async function login({ email, password }) {
  const result = await pool.query(
    `SELECT id, email, password_hash, role
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw createHttpError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    { role: user.role },
    env.JWT_SECRET,
    { subject: user.id, expiresIn: TOKEN_LIFETIME },
  );

  return {
    token,
    user: { id: user.id, email: user.email, role: user.role },
  };
}

module.exports = { login, registerAdmin, registerCustomer };