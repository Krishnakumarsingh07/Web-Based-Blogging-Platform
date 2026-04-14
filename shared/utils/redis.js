const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.log('Redis Client Error', err));
redisClient.on('connect', () => console.log('Redis Client Connected'));

const initRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
  } catch (error) {
    console.error('Redis Initialization Error:', error.message);
    console.error('Please ensure Redis is installed and running on localhost:6379, or set REDIS_URL in your environment.');
    // We don't exit here as some services might still function partially without Redis,
    // although most depend on it.
  }
};

module.exports = {
  redisClient,
  initRedis
};
