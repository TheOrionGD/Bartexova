/**
 * BARTERLY FULL END-TO-END INTEGRATION TEST SUITE AGAINST LIVE INFRASTRUCTURE
 * 
 * Verifies live HTTP endpoints, Fastify server execution connected to real MongoDB Atlas,
 * real Socket.IO client-server messaging, two-sided match engine via HTTP, complete trade
 * pipeline state machine, post-trade review submissions, and negative security/edge cases.
 */

import { io as ioClient } from 'socket.io-client';

const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runEndToEndTests() {
  try {
    console.log('\n======================================================');
    console.log(`🚀 RUNNING COMPREHENSIVE E2E TEST AGAINST LIVE MONGO-ATLAS SERVER (${BASE_URL})`);
    console.log('======================================================\n');

    // Health check
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();
    console.log(`[E2E Step 0] Backend Health Status: ${healthRes.status}`, healthData);

    // ----------------------------------------------------
    // STEP 1: HTTP User Signup / Sync against MongoDB Atlas
    // ----------------------------------------------------
    console.log('\n[E2E Step 1] Syncing User A (Alice) & User B (Bernardo) to MongoDB Atlas over HTTP POST...');

    const userAPayload = {
      firebaseUid: 'atlas-firebase-uid-alice-101',
      name: 'Alice Johnson',
      email: 'alice.atlas@barterly.local',
      neighborhood: 'Downtown Brooklyn',
      bio: 'Acoustic guitar teacher eager to practice conversational Spanish',
      skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Spanish Practice', category: 'Languages' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/alice.jpg'
    };

    const resA = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userAPayload)
    });
    const dataA = await resA.json();
    if (!resA.ok || !dataA.user) throw new Error(`User A HTTP Sync failed: ${JSON.stringify(dataA)}`);
    console.log(`  ✅ User A Created in MongoDB Atlas! ID: ${dataA.user._id} (${dataA.user.name})`);

    const userBPayload = {
      firebaseUid: 'atlas-firebase-uid-bernardo-202',
      name: 'Bernardo Silva',
      email: 'bernardo.atlas@barterly.local',
      neighborhood: 'Downtown Brooklyn',
      bio: 'Native Spanish speaker wanting guitar lessons for acoustic songs',
      skillsOffered: [{ title: 'Spanish Practice', category: 'Languages' }],
      skillsWanted: [{ title: 'Guitar Lessons', category: 'Music' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/bernardo.jpg'
    };

    const resB = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userBPayload)
    });
    const dataB = await resB.json();
    if (!resB.ok || !dataB.user) throw new Error(`User B HTTP Sync failed: ${JSON.stringify(dataB)}`);
    console.log(`  ✅ User B Created in MongoDB Atlas! ID: ${dataB.user._id} (${dataB.user.name})`);

    // ----------------------------------------------------
    // STEP 2: HTTP Two-Sided Reciprocal Match Query
    // ----------------------------------------------------
    console.log('\n[E2E Step 2] Querying /api/matches via HTTP for User A...');
    const matchRes = await fetch(`${BASE_URL}/matches`, {
      headers: { 'Authorization': `Bearer ${userAPayload.firebaseUid}` }
    });
    const matchData = await matchRes.json();
    console.log(`  ✅ HTTP GET /api/matches Status: ${matchRes.status}`);
    console.log(`  Surfaced ${matchData.matches?.length} reciprocal match(es) from MongoDB Atlas:`);
    
    const bernardoMatch = matchData.matches?.find(m => m.matchedUser.name === 'Bernardo Silva');
    if (!bernardoMatch) {
      throw new Error(`Expected reciprocal match for Bernardo, got: ${JSON.stringify(matchData)}`);
    }
    console.log(`  ✅ Reciprocal Match verified: ${bernardoMatch.youOffer.title} ↔ ${bernardoMatch.theyOffer.title}`);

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
    console.log(`  ✅ Trade Proposed in MongoDB Atlas! ID: ${tradeId}, Status: '${tradeData.trade.status}'`);

    // Accept trade
    console.log(`  Updating Trade status to 'accepted' via HTTP PUT...`);
    const acceptRes = await fetch(`${BASE_URL}/trades/${tradeId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'accepted' })
    });
    const acceptData = await acceptRes.json();
    if (!acceptRes.ok || !acceptData.trade || acceptData.trade.status !== 'accepted') {
      throw new Error(`Accept status failed: ${JSON.stringify(acceptData)}`);
    }
    console.log(`  ✅ Trade Status updated to 'accepted'!`);

    // ----------------------------------------------------
    // STEP 4: Realtime Socket.IO Chat Execution
    // ----------------------------------------------------
    console.log('\n[E2E Step 4] Connecting two real Socket.IO clients to live server trade_' + tradeId + '...');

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
        if (msg.text === 'Hola Bernardo! Ready to swap Spanish for Guitar?') {
          clearTimeout(timeout);
          console.log(`  ✅ Client B received real-time WebSocket message: "${msg.text}" from ${msg.senderName}!`);
          resolve(msg);
        }
      });
    });

    await new Promise(r => setTimeout(r, 100));

    clientA.emit('send_message', {
      tradeId,
      text: 'Hola Bernardo! Ready to swap Spanish for Guitar?',
      senderId: dataA.user._id,
      senderName: dataA.user.name
    });

    await messagePromise;

    clientA.disconnect();
    clientB.disconnect();

    // ----------------------------------------------------
    // STEP 5: Complete Trade & Leave 5-Star Review
    // ----------------------------------------------------
    console.log('\n[E2E Step 5] Completing Trade & Submitting Review via HTTP to MongoDB Atlas...');
    const completeRes = await fetch(`${BASE_URL}/trades/${tradeId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'completed' })
    });
    const completeData = await completeRes.json();
    if (!completeRes.ok || !completeData.trade || completeData.trade.status !== 'completed') {
      throw new Error(`Complete status failed: ${JSON.stringify(completeData)}`);
    }
    console.log(`  ✅ Trade completed in MongoDB Atlas at: ${completeData.trade.completedAt}`);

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
        comment: 'Bernardo is a fantastic Spanish conversation partner!'
      })
    });
    const reviewData = await reviewRes.json();
    if (!reviewRes.ok || !reviewData.review) throw new Error(`Review submission failed: ${JSON.stringify(reviewData)}`);
    console.log(`  ✅ 5-Star Review saved to MongoDB Atlas! Rating: ${reviewData.review.rating}/5`);

    // ----------------------------------------------------
    // STEP 6: Negative Edge Cases & Security Guards
    // ----------------------------------------------------
    console.log('\n[E2E Step 6] Testing Negative Edge Cases & Security Guards on live server...');

    // Negative Case 1: One-sided non-matching user
    const userCPayload = {
      firebaseUid: 'atlas-firebase-uid-charlie-303',
      name: 'Charlie Davis',
      email: 'charlie.atlas@barterly.local',
      neighborhood: 'Queens',
      skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Cooking Class', category: 'Culinary' }]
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
    if (matchDataC.matches.length !== 0) {
      throw new Error(`Negative test failed: Charlie should have 0 direct reciprocal matches, got ${matchDataC.matches.length}`);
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
    console.log('🎉 LIVE MONGO-ATLAS END-TO-END VERIFICATION PASSED 100% CLEAN!');
    console.log('======================================================\n');

  } catch (err) {
    console.error('\n❌ E2E Integration Test Failed:', err);
    process.exit(1);
  }
}

runEndToEndTests();
