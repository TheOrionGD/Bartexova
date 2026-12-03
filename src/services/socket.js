import { io } from 'socket.io-client';
import { useStore } from '../store/useStore';
import { showWebNotification } from './notifications';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    socket.on('receive_message', (msg) => {
      const state = useStore.getState();
      if (state.userProfile && msg.senderId !== state.userProfile._id) {
        state.addNotification({
          type: 'message',
          title: `New Message from ${msg.senderName || 'Trade Partner'}`,
          body: msg.text,
        });
        showWebNotification(`New Message from ${msg.senderName}`, msg.text);
      }
    });

    socket.on('trade_update', (tradeData) => {
      const state = useStore.getState();
      state.addNotification({
        type: 'trade',
        title: 'Trade Updated!',
        body: `Status changed to: ${tradeData.status.toUpperCase()}`,
        trade: tradeData
      });
      showWebNotification('Bartexova Trade Update', `Trade status: ${tradeData.status}`);
      state.fetchTrades();
    });
  }
  return socket;
}

export function reconnectSocket() {
  if (socket) {
    if (!socket.connected) {
      console.log('[Bartexova Socket] Reconnecting socket connection...');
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
