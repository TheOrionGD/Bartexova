import { getDb, ObjectId } from './db.js';

export function setupSocketIO(io) {
  io.on('connection', (socket) => {
    console.log(`[Bartexova Socket] User connected: ${socket.id}`);

    // Join room for specific trade chat
    socket.on('join_trade_room', ({ tradeId, userId }) => {
      const room = `trade_${tradeId}`;
      socket.join(room);
      console.log(`[Bartexova Socket] Socket ${socket.id} (user ${userId}) joined room ${room}`);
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
        const trade = await db.collection('trades').findOne({
          $or: [
            { _id: tradeId.toString() },
            ...(ObjectId.isValid(tradeId) ? [{ _id: new ObjectId(tradeId) }] : [])
          ]
        });
        if (!trade) return;

        const partnerId = trade.userA === senderId.toString() ? trade.userB : trade.userA;
        const sender = await db.collection('users').findOne({
          $or: [
            { _id: senderId.toString() },
            ...(ObjectId.isValid(senderId) ? [{ _id: new ObjectId(senderId) }] : [])
          ]
        });
        const partner = await db.collection('users').findOne({
          $or: [
            { _id: partnerId.toString() },
            ...(ObjectId.isValid(partnerId) ? [{ _id: new ObjectId(partnerId) }] : [])
          ]
        });

        const senderBlocked = sender?.blockedUsers || [];
        const partnerBlocked = partner?.blockedUsers || [];

        if (senderBlocked.includes(partnerId) || partnerBlocked.includes(senderId.toString())) {
          console.warn(`[Bartexova Socket] Message blocked due to user block relation.`);
          return;
        }

        await db.collection('messages').insertOne(messageDoc);

        // Broadcast to all clients in this trade room
        const room = `trade_${tradeId}`;
        io.to(room).emit('receive_message', messageDoc);
      } catch (err) {
        console.error('[Bartexova Socket] Error saving message:', err);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Bartexova Socket] User disconnected: ${socket.id}`);
    });
  });
}
