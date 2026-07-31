import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import admin from 'firebase-admin';
import { connectDb, getDb, ObjectId, recalculateUserReputation } from './db.js';
import { verifyAuthToken } from './authMiddleware.js';
import { findTwoSidedMatches } from './matchingEngine.js';
import { setupSocketIO } from './socketHandler.js';
import {
  userProfileSchema,
  userUpdateSchema,
  fcmTokenSchema,
  tradeProposalSchema,
  tradeStatusSchema,
  sessionStatusSchema,
  reviewSchema,
  resolveDisputeSchema
} from './schemas.js';

const envPath = fs.existsSync('backend/.env') ? 'backend/.env' : '.env';
dotenv.config({ path: envPath });

const PORT = process.env.PORT || 4000;
const fastify = Fastify({ logger: true });

// Register CORS
await fastify.register(fastifyCors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
});

// Setup Socket.IO on Fastify HTTP Server
const io = new Server(fastify.server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
setupSocketIO(io);

// Health-check — Render and uptime monitors hit GET / to verify the service is alive
fastify.get('/', async (_req, reply) => {
  reply.send({ status: 'ok', service: 'Barterly API' });
});

// Helper for MongoDB ObjectId or String query
function idQuery(id) {
  if (!id) return null;
  const queries = [{ _id: id.toString() }];
  if (ObjectId.isValid(id)) {
    try {
      queries.push({ _id: new ObjectId(id) });
    } catch (e) {}
  }
  return { $or: queries };
}

// Push notification sender helper with FCM token lookup & real admin.messaging().send dispatch
async function sendPushNotification(userId, title, body, customData = {}) {
  if (!userId) return null;
  const db = getDb();
  const targetUser = await db.collection('users').findOne(idQuery(userId));
  if (!targetUser || !targetUser.fcmToken) {
    console.log(`[Barterly FCM Push] Skipped send to User ${userId} (No FCM token registered)`);
    return null;
  }
  console.log(`[Barterly FCM Push] Dispatching Notification to User ${targetUser.name || userId} [Token: ${targetUser.fcmToken}]: "${title}" - ${body}`);

  try {
    if (admin.apps && admin.apps.length > 0) {
      const message = {
        token: targetUser.fcmToken,
        notification: { title, body },
        data: {
          title,
          body,
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
          ...customData
        }
      };
      const response = await admin.messaging().send(message);
      console.log(`[Barterly FCM Push] SUCCESS: Real FCM Push message sent! Message ID: ${response}`);
      return { success: true, messageId: response, fcmToken: targetUser.fcmToken };
    } else {
      console.log(`[Barterly FCM Push] Firebase Admin app not initialized. Logged payload for mock mode.`);
      return { success: true, mock: true, fcmToken: targetUser.fcmToken };
    }
  } catch (err) {
    console.warn(`[Barterly FCM Push] Error delivering FCM push via Firebase Admin: ${err.message}`);
    return { success: false, error: err.message, fcmToken: targetUser.fcmToken };
  }
}

// Test Push Endpoint for manual FCM delivery testing on Google Play services devices
fastify.post('/api/notifications/test-push', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const targetFcmToken = req.body?.fcmToken || currentUser.fcmToken;
  const title = req.body?.title || '🔔 Barterly Test Push Notification';
  const body = req.body?.body || 'Tap to wake Barterly from background and trigger socket reconnection!';

  if (!targetFcmToken) {
    return reply.status(400).send({
      error: 'No FCM token provided or registered for current user. Pass fcmToken in body or call POST /api/users/fcm-token first.'
    });
  }

  try {
    if (admin.apps && admin.apps.length > 0) {
      const message = {
        token: targetFcmToken,
        notification: { title, body },
        data: { title, body, type: 'test_push', timestamp: new Date().toISOString() }
      };
      const messageId = await admin.messaging().send(message);
      console.log(`[Barterly FCM Push] Test push sent successfully to token ${targetFcmToken}, Message ID: ${messageId}`);
      return { success: true, messageId, fcmToken: targetFcmToken, title, body };
    } else {
      return reply.status(400).send({ error: 'Firebase Admin SDK is not initialized. Ensure service account JSON exists.' });
    }
  } catch (err) {
    return reply.status(500).send({ error: 'FCM push dispatch failed', details: err.message });
  }
});

// Health check endpoint
fastify.get('/api/health', async () => {
  return { status: 'ok', service: 'Barterly Standalone Backend', phase: 'Phase 2 - Scheduling & Reputation', timestamp: new Date() };
});

// Config endpoint for Firebase client initialization
fastify.get('/api/config/firebase', async () => {
  return {
    apiKey: process.env.FIREBASE_API_KEY || "AIzaSyBarterlyStandaloneMockKey",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "barterly-2026.firebaseapp.com",
    projectId: process.env.FIREBASE_PROJECT_ID || "barterly-2026",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "barterly-2026.firebasestorage.app",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "58112540224",
    appId: process.env.FIREBASE_APP_ID || "1:58112540224:web:983e53ecaa567487fbe9a5"
  };
});

// --- AUTH & USER PROFILE ROUTES ---

fastify.post('/api/auth/sync', async (req, reply) => {
  const result = userProfileSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { firebaseUid, name, email, neighborhood, bio, skillsOffered, skillsWanted } = result.data;
  const db = getDb();

  let user = await db.collection('users').findOne({ firebaseUid });

  if (!user) {
    const newDoc = {
      firebaseUid,
      name,
      email,
      neighborhood,
      bio: bio || '',
      skillsOffered,
      skillsWanted,
      averageRating: 5.0,
      completedTradeCount: 0,
      noShowRate: 0.0,
      createdAt: new Date()
    };
    const res = await db.collection('users').insertOne(newDoc);
    user = { _id: res.insertedId, ...newDoc };
  } else {
    await db.collection('users').updateOne(
      { firebaseUid },
      { $set: { name, neighborhood, bio: bio || '', skillsOffered, skillsWanted } }
    );
    user = await db.collection('users').findOne({ firebaseUid });
  }

  return { success: true, user };
});

fastify.get('/api/users/me', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const user = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!user) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  // Recalculate and update denormalized stats
  const updatedStats = await recalculateUserReputation(db, user._id.toString());
  const freshUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });

  return {
    ...freshUser,
    ...updatedStats
  };
});

fastify.put('/api/users/profile', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = userUpdateSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const { name, neighborhood, bio, skillsOffered, skillsWanted } = result.data;

  await db.collection('users').updateOne(
    { firebaseUid: req.user.firebaseUid },
    { $set: { name, neighborhood, bio: bio || '', skillsOffered, skillsWanted } }
  );

  const updatedUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  return { success: true, user: updatedUser };
});

fastify.post('/api/users/fcm-token', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = fcmTokenSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { fcmToken } = result.data;
  const db = getDb();

  const res = await db.collection('users').findOneAndUpdate(
    { firebaseUid: req.user.firebaseUid },
    { $set: { fcmToken } },
    { returnDocument: 'after' }
  );

  const updatedUser = res?.value || res;
  if (!updatedUser) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  return { success: true, fcmToken };
});

// --- BROWSE & MATCHING ROUTES ---

fastify.get('/api/browse', async (req, reply) => {
  const { neighborhood, category, search } = req.query;
  const db = getDb();

  let query = {};
  if (neighborhood) query.neighborhood = neighborhood;

  let users = await db.collection('users').find(query).toArray();

  if (category) {
    users = users.filter(u =>
      u.skillsOffered?.some(s => s.category?.toLowerCase() === category.toLowerCase()) ||
      u.skillsWanted?.some(s => s.category?.toLowerCase() === category.toLowerCase())
    );
  }

  if (search) {
    const q = search.toLowerCase();
    users = users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.neighborhood.toLowerCase().includes(q) ||
      u.skillsOffered?.some(s => s.title.toLowerCase().includes(q)) ||
      u.skillsWanted?.some(s => s.title.toLowerCase().includes(q))
    );
  }

  return { users };
});

fastify.get('/api/matches', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });

  if (!currentUser) {
    return reply.status(404).send({ error: 'Current user not found' });
  }

  const allUsers = await db.collection('users').find({}).toArray();
  const matches = findTwoSidedMatches(currentUser, allUsers);

  return { matches, totalMatches: matches.length };
});

// --- TRADE PROPOSAL, SCHEDULING & SESSIONS ROUTES ---

// Propose a Trade with Scheduling & Recurring support
fastify.post('/api/trades', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = tradeProposalSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const userA = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!userA) return reply.status(404).send({ error: 'User profile not found' });

  const { targetUserId, offeredByMe, requestedFromTarget, scheduledAt, recurring } = result.data;
  
  const userB = await db.collection('users').findOne({
    $or: [
      { firebaseUid: targetUserId },
      { _id: targetUserId.toString() },
      ...(ObjectId.isValid(targetUserId) ? [{ _id: new ObjectId(targetUserId) }] : [])
    ]
  });

  if (!userB) return reply.status(404).send({ error: 'Target trade partner not found' });

  const tradeDoc = {
    _id: new ObjectId().toString(),
    userA: userA._id.toString(),
    userB: userB._id.toString(),
    offeredByA: offeredByMe,
    offeredByB: requestedFromTarget,
    status: 'proposed',
    scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(Date.now() + 86400000),
    recurring: !!recurring,
    createdAt: new Date(),
    completedAt: null
  };

  await db.collection('trades').insertOne(tradeDoc);

  // If trade is marked as recurring, generate 4 weekly trade_sessions documents
  if (tradeDoc.recurring) {
    const baseDate = tradeDoc.scheduledAt || new Date();
    for (let i = 0; i < 4; i++) {
      const sessionDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
      await db.collection('trade_sessions').insertOne({
        _id: new ObjectId().toString(),
        tradeId: tradeDoc._id.toString(),
        sessionDate,
        status: 'scheduled',
        createdAt: new Date()
      });
    }
  }

  // Trigger FCM Push notification
  await sendPushNotification(
    userB._id,
    'New Trade Proposed!',
    `${userA.name} proposed to swap ${offeredByMe} for ${requestedFromTarget}`
  );

  return { success: true, trade: tradeDoc };
});

// List User Trades
fastify.get('/api/trades', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentId = currentUser._id.toString();
  const rawTrades = await db.collection('trades').find({
    $or: [{ userA: currentId }, { userB: currentId }]
  }).toArray();

  const enrichedTrades = await Promise.all(rawTrades.map(async (t) => {
    const userADetails = await db.collection('users').findOne(idQuery(t.userA));
    const userBDetails = await db.collection('users').findOne(idQuery(t.userB));

    const sessions = await db.collection('trade_sessions').find({ tradeId: t._id.toString() }).toArray();

    return {
      ...t,
      userADetails: userADetails ? { _id: userADetails._id, name: userADetails.name, neighborhood: userADetails.neighborhood } : null,
      userBDetails: userBDetails ? { _id: userBDetails._id, name: userBDetails.name, neighborhood: userBDetails.neighborhood } : null,
      isUserA: t.userA === currentId,
      sessions
    };
  }));

  return { trades: enrichedTrades };
});

// Update Trade Status (proposed -> accepted -> completed -> cancelled)
fastify.put('/api/trades/:id/status', { preHandler: verifyAuthToken }, async (req, reply) => {
  const tradeId = req.params.id;
  const result = tradeStatusSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { status } = result.data;
  const db = getDb();

  const updateFields = { status };
  if (status === 'completed') {
    updateFields.completedAt = new Date();
  }

  const res = await db.collection('trades').updateOne(
    idQuery(tradeId),
    { $set: updateFields }
  );

  if (res.matchedCount === 0) {
    return reply.status(404).send({ error: 'Trade not found' });
  }

  const updatedTrade = await db.collection('trades').findOne(idQuery(tradeId));

  // Recalculate denormalized stats on completion
  if (status === 'completed') {
    await recalculateUserReputation(db, updatedTrade.userA);
    await recalculateUserReputation(db, updatedTrade.userB);
  }

  // Trigger FCM Push notification
  if (status === 'accepted') {
    const notifyTarget = req.user.firebaseUid === updatedTrade.userA ? updatedTrade.userB : updatedTrade.userA;
    await sendPushNotification(notifyTarget, 'Trade Proposal Accepted!', 'Your trade proposal was accepted! Open chat to coordinate details.');
  }

  return { success: true, trade: updatedTrade };
});

// --- TRADE SESSIONS & NO-SHOW TRACKING ---

const getSessionsHandler = async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentId = currentUser._id.toString();
  const userTrades = await db.collection('trades').find({
    $or: [{ userA: currentId }, { userB: currentId }]
  }).toArray();

  const tradeIds = userTrades.map(t => t._id.toString());
  if (tradeIds.length === 0) {
    return { sessions: [] };
  }

  const sessions = await db.collection('trade_sessions').find({ tradeId: { $in: tradeIds } }).toArray();

  const enrichedSessions = sessions.map(s => {
    const parentTrade = userTrades.find(t => t._id.toString() === s.tradeId.toString());
    return {
      ...s,
      trade: parentTrade
    };
  });

  return { sessions: enrichedSessions };
};

// Scope sessions list to trade participants only
fastify.get('/api/sessions', { preHandler: verifyAuthToken }, getSessionsHandler);
fastify.get('/api/trades/sessions', { preHandler: verifyAuthToken }, getSessionsHandler);

// Update Trade Session Status (scheduled -> completed / no_show_a / no_show_b / cancelled)
fastify.put('/api/sessions/:id/status', { preHandler: verifyAuthToken }, async (req, reply) => {
  const sessionId = req.params.id;
  const result = sessionStatusSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { status } = result.data;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  // 1. Ownership check: Requester must be userA or userB
  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  // 2. No self-marking check: User A cannot set no_show_a; User B cannot set no_show_b
  if ((isUserA && status === 'no_show_a') || (isUserB && status === 'no_show_b')) {
    return reply.status(403).send({ error: 'Forbidden: You cannot mark yourself as a no-show' });
  }

  // 3. Time guard check: Cannot transition away from scheduled before sessionDate
  if (['completed', 'no_show_a', 'no_show_b'].includes(status)) {
    const sessionTime = new Date(session.sessionDate).getTime();
    if (Date.now() < sessionTime) {
      return reply.status(400).send({ error: 'Bad Request: Cannot update session status before sessionDate' });
    }
  }

  // 4. Single mutable transition check: Cannot overwrite once status leaves scheduled
  if (session.status !== 'scheduled') {
    return reply.status(400).send({
      error: 'Session status is already resolved and cannot be modified. Submit a dispute via POST /api/sessions/:id/dispute instead.'
    });
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: { status } }
  );

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));

  // Fetch parent trade to recalculate reputation for both parties
  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  return { success: true, session: updatedSession };
});

// Flag Session for Dispute
fastify.post('/api/sessions/:id/dispute', { preHandler: verifyAuthToken }, async (req, reply) => {
  const sessionId = req.params.id;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: { disputed: true, disputeResolution: 'pending' } }
  );

  // Recalculate reputation for both parties to exclude disputed session from math
  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  return { success: true, session: updatedSession };
});

// Resolve Session Dispute
fastify.put('/api/sessions/:id/resolve-dispute', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = resolveDisputeSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { resolution } = result.data;
  const sessionId = req.params.id;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  if (!session.disputed || session.disputeResolution !== 'pending') {
    return reply.status(400).send({
      error: 'Dispute is not pending or has already been resolved.'
    });
  }

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  const updateFields = { disputeResolution: resolution };
  if (resolution === 'overturned') {
    updateFields.status = 'completed';
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: updateFields }
  );

  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  return { success: true, session: updatedSession };
});

// --- REVIEWS & REPUTATION ---

fastify.post('/api/reviews', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = reviewSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const reviewer = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!reviewer) return reply.status(404).send({ error: 'Reviewer profile not found' });

  const { tradeId, revieweeId, rating, comment } = result.data;

  const trade = await db.collection('trades').findOne(idQuery(tradeId));
  if (!trade) {
    return reply.status(404).send({ error: 'Cannot review non-existent trade' });
  }
  if (trade.status !== 'completed') {
    return reply.status(400).send({ error: 'Cannot review trade before completion' });
  }

  const reviewDoc = {
    _id: new ObjectId().toString(),
    tradeId,
    reviewerId: reviewer._id.toString(),
    reviewerName: reviewer.name,
    revieweeId: revieweeId.toString(),
    rating,
    comment: comment || '',
    createdAt: new Date()
  };

  await db.collection('reviews').insertOne(reviewDoc);

  // Recalculate denormalized reputation for reviewee
  await recalculateUserReputation(db, revieweeId);

  return { success: true, review: reviewDoc };
});

fastify.get('/api/reviews/:userId', async (req, reply) => {
  const db = getDb();
  const reviews = await db.collection('reviews').find({ revieweeId: req.params.userId.toString() }).toArray();
  return { reviews };
});

// --- CHAT MESSAGES ---

fastify.get('/api/messages/:tradeId', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const messages = await db.collection('messages').find({ tradeId: req.params.tradeId.toString() }).toArray();
  return { messages };
});

// Start Server
async function start() {
  await connectDb();
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`[Barterly Fastify Server] Running on http://localhost:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
