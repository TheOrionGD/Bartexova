import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { connectDb, getDb, ObjectId, recalculateUserReputation } from './db.js';
import { verifyAuthToken } from './authMiddleware.js';
import { findTwoSidedMatches } from './matchingEngine.js';
import { setupSocketIO } from './socketHandler.js';
import {
  userProfileSchema,
  userUpdateSchema,
  tradeProposalSchema,
  tradeStatusSchema,
  sessionStatusSchema,
  reviewSchema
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

// Push notification mock sender helper (wired for Capacitor FCM)
function sendPushNotification(userId, title, body) {
  console.log(`[Barterly FCM Push] Sending Notification to User ${userId}: "${title}" - ${body}`);
}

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
  sendPushNotification(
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
    sendPushNotification(notifyTarget, 'Trade Proposal Accepted!', 'Your trade proposal was accepted! Open chat to coordinate details.');
  }

  return { success: true, trade: updatedTrade };
});

// --- TRADE SESSIONS & NO-SHOW TRACKING ---

// Fetch Upcoming & Historical Trade Sessions
fastify.get('/api/sessions', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentId = currentUser._id.toString();
  const userTrades = await db.collection('trades').find({
    $or: [{ userA: currentId }, { userB: currentId }]
  }).toArray();

  const tradeIds = userTrades.map(t => t._id.toString());
  const sessions = await db.collection('trade_sessions').find({ tradeId: { $in: tradeIds } }).toArray();

  const enrichedSessions = sessions.map(s => {
    const parentTrade = userTrades.find(t => t._id.toString() === s.tradeId.toString());
    return {
      ...s,
      trade: parentTrade
    };
  });

  return { sessions: enrichedSessions };
});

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

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: { status } }
  );

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));

  // Fetch parent trade to recalculate reputation for both parties
  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (parentTrade) {
    await recalculateUserReputation(db, parentTrade.userA);
    await recalculateUserReputation(db, parentTrade.userB);
  }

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
