const amqp = require('amqplib');

let connection = null;
let channel = null;
let retryCount = 0;
const MAX_RETRIES = 5;
const RETRY_DELAY = 5000; // 5 seconds

const connectRabbitMQ = async () => {
  try {
    const amqpServer = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(amqpServer);
    channel = await connection.createChannel();
    
    // Reset retry count on successful connection
    retryCount = 0;
    
    console.log('RabbitMQ Connected');
    
    // Handle unexpected connection closes
    connection.on('close', () => {
      console.warn('RabbitMQ connection closed unexpectedly');
      channel = null;
    });
    
    connection.on('error', (error) => {
      console.error('RabbitMQ connection error:', error.message);
      channel = null;
    });
    
    return channel;
  } catch (error) {
    console.error('RabbitMQ Connection Error:', error.message);
    
    if (retryCount < MAX_RETRIES) {
      retryCount++;
      console.log(`Retrying RabbitMQ connection in ${RETRY_DELAY}ms... (Attempt ${retryCount}/${MAX_RETRIES})`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return connectRabbitMQ();
    }
    
    console.error('Please ensure RabbitMQ is installed and running on localhost:5672, or set RABBITMQ_URL in your environment.');
    process.exit(1);
  }
};

const getChannel = () => {
  if (!channel) {
    throw new Error('RabbitMQ channel not initialized. Call connectRabbitMQ first.');
  }
  return channel;
};

// Publish message helper with retry logic
const publishToExchange = async (exchangeName, routingKey, data) => {
  try {
    if (!channel) throw new Error('No RabbitMQ channel');
    
    await channel.assertExchange(exchangeName, 'topic', { durable: true });
    const published = channel.publish(
      exchangeName, 
      routingKey, 
      Buffer.from(JSON.stringify(data)), 
      { persistent: true }
    );
    
    if (!published) {
      console.warn(`Failed to publish to ${exchangeName}:${routingKey}, channel buffer is full`);
      // Channel is temporarily blocked, this is usually recoverable
      return;
    }
    
    console.log(`Published event to ${exchangeName}:${routingKey}`);
  } catch (error) {
    console.error(`Error publishing to ${exchangeName}:${routingKey}:`, error.message);
    // Don't throw - let the caller handle partial failures
  }
};

module.exports = {
  connectRabbitMQ,
  getChannel,
  publishToExchange
};
