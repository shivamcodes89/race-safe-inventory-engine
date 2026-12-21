const { createApp } = require('./app');
const { pool } = require('./src/config/database');
const { env } = require('./src/config/env');
const logger = require('./src/config/logger');
const { redisClient } = require('./src/config/redis');

const server = createApp().listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'Inventory engine API listening');
});

server.on('error', (error) => {
  logger.fatal({ err: error }, 'HTTP server failed to start');
  process.exitCode = 1;
});

function shutdown(signal) {
  logger.info({ signal }, 'Shutting down HTTP server');

  server.close((serverError) => {
    if (serverError) {
      logger.error({ err: serverError }, 'HTTP server shutdown failed');
      process.exitCode = 1;
    }

    pool
      .end()
      .then(() => {
        redisClient.disconnect();
        logger.info('HTTP server shutdown complete');
      })
      .catch((error) => {
        logger.error({ err: error }, 'Dependency shutdown failed');
        redisClient.disconnect();
        process.exitCode = 1;
      });
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

module.exports = { server };