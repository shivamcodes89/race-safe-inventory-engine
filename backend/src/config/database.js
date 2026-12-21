const { Pool } = require('pg');
const { env } = require('./env');

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 1000,
});

async function checkDatabase() {
  await pool.query('SELECT 1');
}

module.exports = { pool, checkDatabase };