import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3000';

let socket;

export const initiateSocketConnection = (userId) => {
  socket = io(SOCKET_URL);
  
  socket.on('connect', () => {
    console.log('Connected to socket gateway');
    if (userId) {
        socket.emit('register', userId);
    }
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) socket.disconnect();
};

export const getSocket = () => socket;
