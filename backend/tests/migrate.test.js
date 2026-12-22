const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { getMigrationFiles, runMigrations } = require('../scripts/migrate');

describe('database migrations', () => {
  test('applies each migration once and records the applied version', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'inventory-migrations-'));
    const migrationSql = 'CREATE TABLE example (id INTEGER PRIMARY KEY);';
    await fs.writeFile(
      path.join(directory, '001_example.sql'),
      migrationSql,
    );

    const appliedVersions = new Set();
    const queries = [];
    const client = {
      query: jest.fn(async (sql, values = []) => {
        const statement = sql.trim();
        queries.push(statement);

        if (statement === 'SELECT version FROM schema_migrations') {
          return {
            rows: [...appliedVersions].map((version) => ({ version })),
          };
        }
        if (statement.startsWith('INSERT INTO schema_migrations')) {
          appliedVersions.add(values[0]);
        }

        return { rows: [] };
      }),
    };

    try {
      await expect(runMigrations({ client, directory })).resolves.toEqual([
        '001_example',
      ]);
      await expect(runMigrations({ client, directory })).resolves.toEqual([]);

      expect(queries.filter((query) => query === migrationSql)).toHaveLength(1);
      expect(queries.filter((query) => query === 'BEGIN')).toHaveLength(1);
      expect(queries.filter((query) => query === 'COMMIT')).toHaveLength(1);
      expect(appliedVersions).toEqual(new Set(['001_example']));
    } finally {
      await fs.rm(directory, { recursive: true, force: true });
    }
  });

  test('rejects migration files without a versioned filename', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'inventory-migrations-'));
    await fs.writeFile(path.join(directory, 'initial.sql'), 'SELECT 1;');

    try {
      await expect(getMigrationFiles(directory)).rejects.toThrow(
        'Invalid migration filename: initial.sql',
      );
    } finally {
      await fs.rm(directory, { recursive: true, force: true });
    }
  });
});
