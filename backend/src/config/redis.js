const Redis = require('ioredis');
const { env } = require('./env');
const logger = require('./logger');

const redisClient = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  connectTimeout: 1000,
  maxRetriesPerRequest: 1,
  retryStrategy: () => null,
});

redisClient.on('error', (error) => {
  logger.warn({ errorName: error.name }, 'Redis connection error');
});

async function checkRedis() {
  await redisClient.ping();
}

module.exports = { redisClient, checkRedis };