const fs = require('node:fs/promises');
const path = require('node:path');
const { pool } = require('../src/config/database');
const logger = require('../src/config/logger');

const migrationsDirectory = path.join(__dirname, '..', 'migrations');
const lockNamespace = 1481511767;
const lockId = 1;
const migrationFilenamePattern = /^(\d+_[a-z0-9_]+)\.sql$/;

async function getMigrationFiles(directory = migrationsDirectory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.sql'))
    .map((entry) => {
      const match = migrationFilenamePattern.exec(entry.name);
      if (!match) {
        throw new Error(`Invalid migration filename: ${entry.name}`);
      }

      return { version: match[1], filename: entry.name };
    })
    .sort((left, right) => left.filename.localeCompare(right.filename));

  for (let index = 1; index < files.length; index += 1) {
    if (files[index - 1].version === files[index].version) {
      throw new Error(`Duplicate migration version: ${files[index].version}`);
    }
  }

  return files;
}

async function runMigrations({
  client: providedClient,
  directory = migrationsDirectory,
} = {}) {
  const client = providedClient || (await pool.connect());
  const releaseClient = !providedClient;
  let lockAcquired = false;

  try {
    await client.query('SELECT pg_advisory_lock($1, $2)', [lockNamespace, lockId]);
    lockAcquired = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const files = await getMigrationFiles(directory);
    const appliedResult = await client.query('SELECT version FROM schema_migrations');
    const appliedVersions = new Set(
      appliedResult.rows.map((row) => row.version),
    );
    const appliedNow = [];

    for (const file of files) {
      if (appliedVersions.has(file.version)) {
        continue;
      }

      const sql = await fs.readFile(
        path.join(directory, file.filename),
        'utf8',
      );
      await client.query('BEGIN');

      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [
          file.version,
        ]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }

      appliedNow.push(file.version);
    }

    return appliedNow;
  } finally {
    try {
      if (lockAcquired) {
        await client.query('SELECT pg_advisory_unlock($1, $2)', [
          lockNamespace,
          lockId,
        ]);
      }
    } finally {
      if (releaseClient) {
        client.release();
      }
    }
  }
}

if (require.main === module) {
  runMigrations()
    .then((applied) => {
      if (applied.length === 0) {
        logger.info('Database schema is already up to date');
        return;
      }

      logger.info({ migrations: applied }, 'Database migrations applied');
    })
    .catch((error) => {
      logger.error({ err: error }, 'Database migration failed');
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { getMigrationFiles, runMigrations };
