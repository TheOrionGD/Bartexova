import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { connectDb, getDb, ObjectId } from './db.js';
import { verifyAuthToken } from './authMiddleware.js';
import { findTwoSidedMatches } from './matchingEngine.js';
import { setupSocketIO } from './socketHandler.js';
import {
  userProfileSchema,
  userUpdateSchema,
  tradeProposalSchema,
  tradeStatusSchema,
  reviewSchema
} from './schemas.js';

dotenv.config();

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

// Health check endpoint
fastify.get('/api/health', async () => {
  return { status: 'ok', service: 'Barterly Standalone Backend', timestamp: new Date() };
});

// Endpoint for frontend to safely fetch Firebase Web configuration from backend env
fastify.get('/api/config/firebase', async () => {
  return {
    apiKey: process.env.FIREBASE_API_KEY || "AIzaSyBarterlyStandaloneMockKey",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "barterly-app.firebaseapp.com",
    projectId: process.env.FIREBASE_PROJECT_ID || "barterly-app",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "barterly-app.appspot.com",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "109876543210",
    appId: process.env.FIREBASE_APP_ID || "1:109876543210:web:barterly12345"
  };
});

// --- AUTH & USER PROFILE ROUTES ---

// Sync User on Sign-in / Setup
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

// Get Current User Profile
fastify.get('/api/users/me', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const user = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!user) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  // Calculate aggregated stats
  const completedCount = await db.collection('trades').countDocuments({
    $or: [{ userA: user._id.toString() }, { userB: user._id.toString() }],
    status: 'completed'
  });

  const reviews = await db.collection('reviews').find({ revieweeId: user._id.toString() }).toArray();
  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : '5.0';

  return {
    ...user,
    totalTradesCompleted: completedCount,
    averageRating: parseFloat(avgRating)
  };
});

// Update Profile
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

// Browse Skills & Users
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

// Calculate Two-Sided Reciprocal Matches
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

// --- TRADE PROPOSAL & MANAGEMENT ROUTES ---

// Propose a Trade
fastify.post('/api/trades', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = tradeProposalSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const userA = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!userA) return reply.status(404).send({ error: 'User profile not found' });

  const { targetUserId, offeredByMe, requestedFromTarget } = result.data;
  const userB = await db.collection('users').findOne({
    $or: [{ _id: targetUserId }, { firebaseUid: targetUserId }]
  });

  if (!userB) return reply.status(404).send({ error: 'Target trade partner not found' });

  const tradeDoc = {
    _id: new ObjectId().toString(),
    userA: userA._id.toString(),
    userB: userB._id.toString(),
    offeredByA: offeredByMe,
    offeredByB: requestedFromTarget,
    status: 'proposed',
    createdAt: new Date(),
    completedAt: null
  };

  await db.collection('trades').insertOne(tradeDoc);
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

  // Populate user details for trades
  const enrichedTrades = await Promise.all(rawTrades.map(async (t) => {
    const userADetails = await db.collection('users').findOne({ _id: t.userA });
    const userBDetails = await db.collection('users').findOne({ _id: t.userB });

    return {
      ...t,
      userADetails: userADetails ? { _id: userADetails._id, name: userADetails.name, neighborhood: userADetails.neighborhood } : null,
      userBDetails: userBDetails ? { _id: userBDetails._id, name: userBDetails.name, neighborhood: userBDetails.neighborhood } : null,
      isUserA: t.userA === currentId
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
    { _id: tradeId },
    { $set: updateFields }
  );

  if (res.matchedCount === 0) {
    return reply.status(404).send({ error: 'Trade not found' });
  }

  const updatedTrade = await db.collection('trades').findOne({ _id: tradeId });
  return { success: true, trade: updatedTrade };
});

// --- REVIEWS & REPUTATION ---

// Submit Review for Completed Trade
fastify.post('/api/reviews', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = reviewSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const reviewer = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!reviewer) return reply.status(404).send({ error: 'Reviewer profile not found' });

  const { tradeId, revieweeId, rating, comment } = result.data;

  const reviewDoc = {
    _id: new ObjectId().toString(),
    tradeId,
    reviewerId: reviewer._id.toString(),
    reviewerName: reviewer.name,
    revieweeId,
    rating,
    comment: comment || '',
    createdAt: new Date()
  };

  await db.collection('reviews').insertOne(reviewDoc);
  return { success: true, review: reviewDoc };
});

// Get Reviews for User
fastify.get('/api/reviews/:userId', async (req, reply) => {
  const db = getDb();
  const reviews = await db.collection('reviews').find({ revieweeId: req.params.userId }).toArray();
  return { reviews };
});

// --- CHAT MESSAGES ---

fastify.get('/api/messages/:tradeId', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const messages = await db.collection('messages').find({ tradeId: req.params.tradeId }).toArray();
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
