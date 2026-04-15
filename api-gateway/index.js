const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { connectRabbitMQ } = require('../shared/utils/rabbitmq');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());

// Logging middleware removed to reduce terminal noise

const proxyConfig = (target) => ({
  target,
  changeOrigin: true,
  onError: (err, req, res) => {
    console.error(`[Gateway] Proxy Error leading to ${target}:`, err.message);
    res.status(502).json({ message: 'Service Unavailable', error: err.message });
  }
});

app.use('/api/auth', createProxyMiddleware(proxyConfig('http://localhost:3001')));
app.use('/api/users', createProxyMiddleware(proxyConfig('http://localhost:3002')));
app.use('/api/posts', createProxyMiddleware(proxyConfig('http://localhost:3003')));
app.use('/api/upload', createProxyMiddleware(proxyConfig('http://localhost:3003/upload')));
app.use('/uploads', createProxyMiddleware(proxyConfig('http://localhost:3003')));
app.use('/api/comments', createProxyMiddleware(proxyConfig('http://localhost:3004')));
app.use('/api/likes', createProxyMiddleware(proxyConfig('http://localhost:3005')));
app.use('/api/notifications', createProxyMiddleware(proxyConfig('http://localhost:3006')));
app.use('/api/bookmarks', createProxyMiddleware(proxyConfig('http://localhost:3007')));


// Track connected users
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);


  socket.on('register', (userId) => {
    connectedUsers.set(userId, socket.id);
    console.log(`Registered user ${userId} to socket ${socket.id}`);
  });

  socket.on('disconnect', () => {
    for (const [userId, sockId] of connectedUsers.entries()) {
      if (sockId === socket.id) {
        connectedUsers.delete(userId);
      }
    }
  });
});

const setupRabbitMQ = async () => {
  try {
    const channel = await connectRabbitMQ();
    await channel.assertExchange('realtime_notifications', 'fanout', { durable: true });
    const q = await channel.assertQueue('', { exclusive: true });
    await channel.bindQueue(q.queue, 'realtime_notifications', '');

    channel.consume(q.queue, (msg) => {
      if (msg) {
        try {
          const payload = JSON.parse(msg.content.toString());
          if (!payload || !payload.targetUserId) {
            console.warn('[Gateway] Received notification with missing targetUserId');
            channel.ack(msg);
            return;
          }
          
          console.log(`The Payload in the QUEUE Is :`, payload);

          // Find if target user is online
          const targetSocket = connectedUsers.get(payload.targetUserId);
          if (targetSocket) {
            io.to(targetSocket).emit('notification', payload);
          }

          channel.ack(msg);
        } catch (error) {
          console.error('[Gateway] Error processing notification message:', error.message);
          channel.ack(msg); // Acknowledge to avoid queue blockage
        }
      }
    });
  } catch (error) {
    console.error('Failed to setup RabbitMQ in Gateway', error);
    // Retry connection after 5 seconds
    setTimeout(setupRabbitMQ, 5000);
  }
};

setupRabbitMQ();

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('[Gateway] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[Gateway] Uncaught Exception:', error);
  process.exit(1);
});

// Handle socket.io errors
io.on('error', (error) => {
  console.error('[Gateway] Socket.io Error:', error);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});


