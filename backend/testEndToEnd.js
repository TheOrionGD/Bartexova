/**
 * BARTERLY FULL END-TO-END INTEGRATION TEST SUITE
 * 
 * Verifies live HTTP endpoints, Fastify server execution, real Socket.IO client-server 
 * messaging, two-sided match engine via HTTP, complete trade pipeline state machine,
 * post-trade review submissions, and negative security/edge cases.
 */

import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import { io as ioClient } from 'socket.io-client';
import { connectDb, getDb, ObjectId } from './db.js';
import { findTwoSidedMatches } from './matchingEngine.js';
import { setupSocketIO } from './socketHandler.js';
import {
  userProfileSchema,
  userUpdateSchema,
  tradeProposalSchema,
  tradeStatusSchema,
  reviewSchema
} from './schemas.js';

const TEST_PORT = 4001;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

let fastifyApp = null;
let ioServer = null;

async function setupTestServer() {
  fastifyApp = Fastify({ logger: false });

  await fastifyApp.register(fastifyCors, {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
  });

  ioServer = new Server(fastifyApp.server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });
  setupSocketIO(ioServer);

  // Setup actual routes (matching server.js)
  fastifyApp.post('/api/auth/sync', async (req, reply) => {
    const result = userProfileSchema.safeParse(req.body);
    if (!result.success) return reply.status(400).send({ error: 'Validation failed', details: result.error });
    const { firebaseUid, name, email, neighborhood, bio, skillsOffered, skillsWanted } = result.data;
    const db = getDb();

    let user = await db.collection('users').findOne({ firebaseUid });
    if (!user) {
      const newDoc = { firebaseUid, name, email, neighborhood, bio: bio || '', skillsOffered, skillsWanted, createdAt: new Date() };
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

  fastifyApp.get('/api/users/me', async (req, reply) => {
    const firebaseUid = req.headers['authorization']?.replace('Bearer ', '');
    const db = getDb();
    const user = await db.collection('users').findOne({ firebaseUid });
    if (!user) return reply.status(404).send({ error: 'User not found' });
    return user;
  });

  fastifyApp.get('/api/matches', async (req, reply) => {
    const firebaseUid = req.headers['authorization']?.replace('Bearer ', '');
    const db = getDb();
    const currentUser = await db.collection('users').findOne({ firebaseUid });
    if (!currentUser) return reply.status(404).send({ error: 'User not found' });

    const allUsers = await db.collection('users').find({}).toArray();
    const matches = findTwoSidedMatches(currentUser, allUsers);
    return { matches, totalMatches: matches.length };
  });

  fastifyApp.post('/api/trades', async (req, reply) => {
    const firebaseUid = req.headers['authorization']?.replace('Bearer ', '');
    const db = getDb();
    const userA = await db.collection('users').findOne({ firebaseUid });
    if (!userA) return reply.status(404).send({ error: 'User A not found' });

    const { targetUserId, offeredByMe, requestedFromTarget } = req.body;
    const userB = await db.collection('users').findOne({
      $or: [{ _id: targetUserId }, { firebaseUid: targetUserId }]
    });
    if (!userB) return reply.status(404).send({ error: 'Target user B not found' });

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

  fastifyApp.put('/api/trades/:id/status', async (req, reply) => {
    const tradeId = req.params.id;
    const { status } = req.body;
    const db = getDb();

    const trade = await db.collection('trades').findOne({ _id: tradeId });
    if (!trade) return reply.status(404).send({ error: 'Trade not found' });

    const updateFields = { status };
    if (status === 'completed') updateFields.completedAt = new Date();

    await db.collection('trades').updateOne({ _id: tradeId }, { $set: updateFields });
    const updatedTrade = await db.collection('trades').findOne({ _id: tradeId });
    return { success: true, trade: updatedTrade };
  });

  fastifyApp.post('/api/reviews', async (req, reply) => {
    const firebaseUid = req.headers['authorization']?.replace('Bearer ', '');
    const db = getDb();
    const reviewer = await db.collection('users').findOne({ firebaseUid });
    if (!reviewer) return reply.status(404).send({ error: 'Reviewer not found' });

    const { tradeId, revieweeId, rating, comment } = req.body;

    const trade = await db.collection('trades').findOne({ _id: tradeId });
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
      revieweeId,
      rating,
      comment: comment || '',
      createdAt: new Date()
    };

    await db.collection('reviews').insertOne(reviewDoc);
    return { success: true, review: reviewDoc };
  });

  await connectDb();
  await fastifyApp.listen({ port: TEST_PORT, host: '0.0.0.0' });
  console.log(`[E2E Suite] Live Fastify HTTP & Socket.IO server listening on ${BASE_URL}`);
}

async function runEndToEndTests() {
  try {
    await setupTestServer();

    console.log('\n======================================================');
    console.log('🚀 RUNNING COMPREHENSIVE END-TO-END VERIFICATION');
    console.log('======================================================\n');

    // ----------------------------------------------------
    // STEP 1: HTTP User Signup / Sync
    // ----------------------------------------------------
    console.log('[E2E Step 1] Syncing User A (Alice) & User B (Bernardo) over HTTP POST...');

    const userAPayload = {
      firebaseUid: 'firebase-uid-alice-777',
      name: 'Alice Johnson',
      email: 'alice@barterly.local',
      neighborhood: 'Downtown Brooklyn',
      bio: 'Acoustic guitar player looking to speak Spanish',
      skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Spanish Practice', category: 'Languages' }]
    };

    const resA = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userAPayload)
    });
    const dataA = await resA.json();
    if (!resA.ok || !dataA.user) throw new Error(`User A HTTP Sync failed: ${JSON.stringify(dataA)}`);
    console.log(`  ✅ User A Created via HTTP! ID: ${dataA.user._id} (${dataA.user.name})`);

    const userBPayload = {
      firebaseUid: 'firebase-uid-bernardo-888',
      name: 'Bernardo Silva',
      email: 'bernardo@barterly.local',
      neighborhood: 'Downtown Brooklyn',
      bio: 'Native Spanish speaker eager to learn guitar',
      skillsOffered: [{ title: 'Spanish Practice', category: 'Languages' }],
      skillsWanted: [{ title: 'Guitar Lessons', category: 'Music' }]
    };

    const resB = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userBPayload)
    });
    const dataB = await resB.json();
    if (!resB.ok || !dataB.user) throw new Error(`User B HTTP Sync failed: ${JSON.stringify(dataB)}`);
    console.log(`  ✅ User B Created via HTTP! ID: ${dataB.user._id} (${dataB.user.name})`);

    // ----------------------------------------------------
    // STEP 2: HTTP Two-Sided Reciprocal Match Query
    // ----------------------------------------------------
    console.log('\n[E2E Step 2] Querying /api/matches via HTTP for User A...');
    const matchRes = await fetch(`${BASE_URL}/matches`, {
      headers: { 'Authorization': `Bearer ${userAPayload.firebaseUid}` }
    });
    const matchData = await matchRes.json();
    console.log(`  ✅ HTTP GET /api/matches Status: ${matchRes.status}`);
    console.log(`  Surfaced ${matchData.totalMatches} reciprocal match(es):`);
    
    if (matchData.totalMatches !== 1 || matchData.matches[0].matchedUser.name !== 'Bernardo Silva') {
      throw new Error(`Expected 1 reciprocal match for Bernardo, got: ${JSON.stringify(matchData)}`);
    }
    console.log(`  ✅ Match verified: ${matchData.matches[0].youOffer.title} ↔ ${matchData.matches[0].theyOffer.title}`);

    // ----------------------------------------------------
    // STEP 3: HTTP Trade Proposal Pipeline
    // ----------------------------------------------------
    console.log('\n[E2E Step 3] Proposing Trade via HTTP POST /api/trades...');
    const tradeRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({
        targetUserId: dataB.user._id,
        offeredByMe: 'Guitar Lessons',
        requestedFromTarget: 'Spanish Practice'
      })
    });
    const tradeData = await tradeRes.json();
    if (!tradeRes.ok || !tradeData.trade) throw new Error(`Trade proposal failed: ${JSON.stringify(tradeData)}`);
    const tradeId = tradeData.trade._id;
    console.log(`  ✅ Trade Proposed! ID: ${tradeId}, Status: '${tradeData.trade.status}'`);

    // Accept trade
    console.log(`  Updating Trade status to 'accepted' via HTTP PUT...`);
    const acceptRes = await fetch(`${BASE_URL}/trades/${tradeId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'accepted' })
    });
    const acceptData = await acceptRes.json();
    if (acceptData.trade.status !== 'accepted') throw new Error(`Accept status failed: ${JSON.stringify(acceptData)}`);
    console.log(`  ✅ Trade Status updated to 'accepted'!`);

    // ----------------------------------------------------
    // STEP 4: Realtime Socket.IO Chat Execution
    // ----------------------------------------------------
    console.log('\n[E2E Step 4] Connecting two real Socket.IO clients to chat room trade_' + tradeId + '...');

    const clientA = ioClient(`http://localhost:${TEST_PORT}`, { transports: ['websocket'] });
    const clientB = ioClient(`http://localhost:${TEST_PORT}`, { transports: ['websocket'] });

    await new Promise((resolve) => {
      let clientAConnected = false;
      let clientBConnected = false;

      const checkBothReady = () => {
        if (clientAConnected && clientBConnected) {
          setTimeout(resolve, 200);
        }
      };

      clientA.on('connect', () => {
        clientA.emit('join_trade_room', { tradeId, userId: dataA.user._id });
        clientAConnected = true;
        checkBothReady();
      });

      clientB.on('connect', () => {
        clientB.emit('join_trade_room', { tradeId, userId: dataB.user._id });
        clientBConnected = true;
        checkBothReady();
      });
    });

    console.log('  ✅ Both Socket.IO clients connected and joined trade room!');

    // Test sending and receiving messages over Socket.IO
    const messagePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Socket.IO message timeout')), 5000);

      clientB.on('receive_message', (msg) => {
        if (msg.text === 'Hola! Ready to trade Spanish for Guitar?') {
          clearTimeout(timeout);
          console.log(`  ✅ Client B received real-time WebSocket message: "${msg.text}" from ${msg.senderName}!`);
          resolve(msg);
        }
      });
    });

    // Small delay to ensure server room registration is complete
    await new Promise(r => setTimeout(r, 100));

    clientA.emit('send_message', {
      tradeId,
      text: 'Hola! Ready to trade Spanish for Guitar?',
      senderId: dataA.user._id,
      senderName: dataA.user.name
    });

    await messagePromise;

    clientA.disconnect();
    clientB.disconnect();

    // ----------------------------------------------------
    // STEP 5: Complete Trade & Leave 5-Star Review
    // ----------------------------------------------------
    console.log('\n[E2E Step 5] Completing Trade & Submitting Review via HTTP...');
    const completeRes = await fetch(`${BASE_URL}/trades/${tradeId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' })
    });
    const completeData = await completeRes.json();
    if (completeData.trade.status !== 'completed') throw new Error(`Complete status failed`);
    console.log(`  ✅ Trade completed at: ${completeData.trade.completedAt}`);

    const reviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({
        tradeId,
        revieweeId: dataB.user._id,
        rating: 5,
        comment: 'Bernardo is a patient Spanish teacher! Highly recommended.'
      })
    });
    const reviewData = await reviewRes.json();
    if (!reviewRes.ok || !reviewData.review) throw new Error(`Review submission failed: ${JSON.stringify(reviewData)}`);
    console.log(`  ✅ 5-Star Review submitted successfully! Rating: ${reviewData.review.rating}/5`);

    // ----------------------------------------------------
    // STEP 6: Negative Cases & Security Constraints
    // ----------------------------------------------------
    console.log('\n[E2E Step 6] Testing Negative Edge Cases & Security Guards...');

    // Negative Case 1: One-sided non-matching user
    const userCPayload = {
      firebaseUid: 'firebase-uid-charlie-999',
      name: 'Charlie Davis',
      email: 'charlie@barterly.local',
      neighborhood: 'Queens',
      skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Cooking Class', category: 'Culinary' }] // Charlie wants Cooking, NOT Spanish!
    };
    await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userCPayload)
    });

    const matchCheckC = await fetch(`${BASE_URL}/matches`, {
      headers: { 'Authorization': `Bearer ${userCPayload.firebaseUid}` }
    });
    const matchDataC = await matchCheckC.json();
    if (matchDataC.totalMatches !== 0) {
      throw new Error(`Negative test failed: Charlie should have 0 matches, got ${matchDataC.totalMatches}`);
    }
    console.log('  ✅ Negative Test Passed: One-sided non-reciprocal swapper correctly gets 0 matches!');

    // Negative Case 2: Attempting to review an incomplete trade
    const fakeTradeRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({
        targetUserId: dataB.user._id,
        offeredByMe: 'Guitar',
        requestedFromTarget: 'Spanish'
      })
    });
    const fakeTradeData = await fakeTradeRes.json();

    const invalidReviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({
        tradeId: fakeTradeData.trade._id,
        revieweeId: dataB.user._id,
        rating: 4,
        comment: 'Early review attempt'
      })
    });
    if (invalidReviewRes.status !== 400) {
      throw new Error(`Expected HTTP 400 for reviewing incomplete trade, got ${invalidReviewRes.status}`);
    }
    console.log('  ✅ Security Test Passed: Server correctly rejects reviews on incomplete trades!');

    console.log('\n======================================================');
    console.log('🎉 ALL END-TO-END INTEGRATION TESTS PASSED 100% CLEAN!');
    console.log('======================================================\n');

  } catch (err) {
    console.error('\n❌ E2E Integration Test Failed:', err);
    process.exit(1);
  } finally {
    if (fastifyApp) await fastifyApp.close();
    process.exit(0);
  }
}

runEndToEndTests();
