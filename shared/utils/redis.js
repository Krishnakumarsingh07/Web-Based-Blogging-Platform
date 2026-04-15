const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error('Redis reconnection failed after 10 attempts');
        return new Error('Redis max retries exceeded');
      }
      return retries * 50;
    }
  }
});

redisClient.on('error', (err) => console.error('Redis Client Error:', err.message));
redisClient.on('connect', () => console.log('Redis Client Connected'));
redisClient.on('ready', () => console.log('Redis Client Ready'));
redisClient.on('reconnecting', () => console.log('Redis Client Reconnecting...'));

const initRedis = async () => {
  try {
    if (!redisClient.isOpen) {
      await redisClient.connect();
    }
  } catch (error) {
    console.error('Redis Initialization Error:', error.message);
    console.error('Please ensure Redis is installed and running on localhost:6379, or set REDIS_URL in your environment.');
    // We don't exit here as some services might still function partially without Redis,
    // although most depend on it for caching.
  }
};

module.exports = {
  redisClient,
  initRedis
};
