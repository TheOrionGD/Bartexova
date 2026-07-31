import { getDb, ObjectId } from './db.js';

export function setupSocketIO(io) {
  io.on('connection', (socket) => {
    console.log(`[Barterly Socket] User connected: ${socket.id}`);

    // Join room for specific trade chat
    socket.on('join_trade_room', ({ tradeId, userId }) => {
      const room = `trade_${tradeId}`;
      socket.join(room);
      console.log(`[Barterly Socket] Socket ${socket.id} (user ${userId}) joined room ${room}`);
    });

    // Handle sending message
    socket.on('send_message', async ({ tradeId, text, senderId, senderName }) => {
      if (!tradeId || !text || !senderId) return;

      const db = getDb();
      const messageDoc = {
        _id: new ObjectId().toString(),
        tradeId: tradeId.toString(),
        senderId: senderId.toString(),
        senderName: senderName || 'Trade Partner',
        text: text.trim(),
        createdAt: new Date()
      };

      try {
        await db.collection('messages').insertOne(messageDoc);

        // Broadcast to all clients in this trade room
        const room = `trade_${tradeId}`;
        io.to(room).emit('receive_message', messageDoc);
      } catch (err) {
        console.error('[Barterly Socket] Error saving message:', err);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Barterly Socket] User disconnected: ${socket.id}`);
    });
  });
}
