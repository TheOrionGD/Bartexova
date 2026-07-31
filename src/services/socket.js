import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling']
    });
  }
  return socket;
}

export function reconnectSocket() {
  if (socket) {
    if (!socket.connected) {
      console.log('[Barterly Socket] Reconnecting socket connection...');
      socket.connect();
    }
  } else {
    getSocket();
  }
}

export function joinTradeRoom(tradeId, userId) {
  const s = getSocket();
  s.emit('join_trade_room', { tradeId, userId });
}

export function sendChatMessage(tradeId, text, senderId, senderName) {
  const s = getSocket();
  s.emit('send_message', { tradeId, text, senderId, senderName });
}

export function subscribeToMessages(callback) {
  const s = getSocket();
  s.on('receive_message', callback);
  return () => {
    s.off('receive_message', callback);
  };
}
