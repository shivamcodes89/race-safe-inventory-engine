const { randomUUID } = require('node:crypto');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const pinoHttp = require('pino-http');
const { checkDatabase } = require('./src/config/database');
const { checkRedis } = require('./src/config/redis');
const logger = require('./src/config/logger');
const errorMiddleware = require('./src/middlewares/error.middleware');
const { env } = require('./src/config/env');
const authRoutes = require('./src/routes/auth.routes');
const inventoryRoutes = require('./src/routes/inventory.routes');
const productRoutes = require('./src/routes/product.routes');

function createApp(
  checks = {
    database: checkDatabase,
    redis: checkRedis,
  },
) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));
  app.use(
    pinoHttp({
      logger,
      genReqId: () => randomUUID(),
    }),
  );

  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/inventory', inventoryRoutes);

  app.get('/health/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/health/ready', async (req, res) => {
    const results = await Promise.all(
      Object.entries(checks).map(async ([name, check]) => {
        try {
          await check();
          return [name, 'ok'];
        } catch (error) {
          req.log.error(
            { dependency: name, errorName: error.name },
            'Readiness check failed',
          );
          return [name, 'unavailable'];
        }
      }),
    );
    const dependencies = Object.fromEntries(results);
    const ready = results.every(([, status]) => status === 'ok');

    return res.status(ready ? 200 : 503).json({
      status: ready ? 'ok' : 'not_ready',
      checks: dependencies,
    });
  });

  app.use((req, res, next) => {
    const error = new Error('Route not found');
    error.status = 404;
    next(error);
  });
  app.use(errorMiddleware);

  return app;
}

module.exports = { createApp };