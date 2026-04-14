const amqp = require('amqplib');

let connection = null;
let channel = null;

const connectRabbitMQ = async () => {
  try {
    const amqpServer = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(amqpServer);
    channel = await connection.createChannel();
    console.log('RabbitMQ Connected');
    return channel;
  } catch (error) {
    console.error('RabbitMQ Connection Error:', error.message);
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

// Publish message helper
const publishToExchange = async (exchangeName, routingKey, data) => {
  if (!channel) throw new Error('No RabbitMQ channel');
  await channel.assertExchange(exchangeName, 'topic', { durable: true });
  channel.publish(exchangeName, routingKey, Buffer.from(JSON.stringify(data)), { persistent: true });
  console.log(`Published event to ${exchangeName}:${routingKey}`);
};

module.exports = {
  connectRabbitMQ,
  getChannel,
  publishToExchange
};
