const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const DEVELOPMENT_JWT_SECRET =
  'local-development-only-secret-change-before-deploy';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://postgres:postgres@localhost:5432/inventory_engine'),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32).default(DEVELOPMENT_JWT_SECRET),
});

function validateEnv(source = process.env) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  if (
    result.data.NODE_ENV === 'production' &&
    result.data.JWT_SECRET === DEVELOPMENT_JWT_SECRET
  ) {
    throw new Error(
      'Invalid environment configuration: JWT_SECRET must be set in production',
    );
  }

  return result.data;
}

const env = validateEnv();

module.exports = { env, validateEnv };