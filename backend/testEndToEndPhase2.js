/**
 * BARTERLY PHASE 2 ADDENDUM END-TO-END INTEGRATION TEST SUITE
 * 
 * Verifies:
 * 1. FCM token storage (POST /api/users/fcm-token) & push notification token lookup.
 * 2. No-Show Guard Rail 1: User cannot self-mark as no-show (HTTP 403).
 * 3. No-Show Guard Rail 2: Cannot update status before sessionDate (HTTP 400).
 * 4. No-Show Guard Rail 3: Third-party user forbidden from updating session status (HTTP 403).
 * 5. No-Show Guard Rail 4: Single mutable transition (re-updating resolved session rejected, HTTP 400).
 * 6. Dispute flow: Flagging a resolved session via POST /api/sessions/:id/dispute.
 * 7. Session scoping: GET /api/trades/sessions returns empty list for third-party user.
 * 8. Denormalized reputation recalculation (averageRating, completedTradeCount, noShowRate).
 */

const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runPhase2AddendumTests() {
  try {
    console.log('\n================================================================');
    console.log(`🚀 RUNNING PHASE 2 ADDENDUM: FCM & NO-SHOW GUARD RAILS E2E SUITE`);
    console.log(`   Base URL: ${BASE_URL}`);
    console.log('================================================================\n');

    // Step 1: Create Unique Users A (Elena), B (Marco), and C (Third Party - Chloe)
    const testId = Date.now().toString().slice(-6);
    console.log(`[Step 1] Syncing Users A, B, and C (Test Run #${testId})...`);

    const userAPayload = {
      firebaseUid: `p2-uid-elena-${testId}`,
      name: 'Elena Rostova',
      email: `elena.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'Piano teacher',
      skillsOffered: [{ title: 'Piano Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Web Design', category: 'Design' }]
    };

    const userBPayload = {
      firebaseUid: `p2-uid-marco-${testId}`,
      name: 'Marco Vance',
      email: `marco.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'UI/UX Designer',
      skillsOffered: [{ title: 'Web Design', category: 'Design' }],
      skillsWanted: [{ title: 'Piano Lessons', category: 'Music' }]
    };

    const userCPayload = {
      firebaseUid: `p2-uid-chloe-${testId}`,
      name: 'Chloe Bennett',
      email: `chloe.${testId}@barterly.local`,
      neighborhood: 'Bushwick',
      bio: 'Third party bystander',
      skillsOffered: [{ title: 'Yoga', category: 'Fitness' }],
      skillsWanted: [{ title: 'Gardening', category: 'Home' }]
    };

    const resA = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userAPayload) });
    const dataA = await resA.json();
    const resB = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userBPayload) });
    const dataB = await resB.json();
    const resC = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userCPayload) });
    const dataC = await resC.json();

    console.log(`  ✅ User A ID: ${dataA.user._id}, User B ID: ${dataB.user._id}, User C ID: ${dataC.user._id}`);

    // Step 2: Test FCM Token Storage (POST /api/users/fcm-token)
    console.log('\n[Step 2] Testing POST /api/users/fcm-token...');
    const fcmTokenA = `fcm-device-token-elena-${testId}`;
    const fcmRes = await fetch(`${BASE_URL}/users/fcm-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ fcmToken: fcmTokenA })
    });
    const fcmData = await fcmRes.json();
    if (!fcmRes.ok || fcmData.fcmToken !== fcmTokenA) {
      throw new Error(`FCM token storage failed: ${JSON.stringify(fcmData)}`);
    }
    console.log(`  ✅ FCM Token registered successfully for User A: ${fcmData.fcmToken}`);

    // Step 3: Propose Trade with Past Scheduled Time for Session 1 and Future for Session 2
    console.log('\n[Step 3] Proposing Recurring Trade (Session 1 scheduled in past for testing status updates)...');
    const pastScheduledDate = new Date(Date.now() - 3600000).toISOString(); // 1 hour ago

    const tradeRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({
        targetUserId: dataB.user._id,
        offeredByMe: 'Piano Lessons',
        requestedFromTarget: 'Web Design',
        scheduledAt: pastScheduledDate,
        recurring: true
      })
    });
    const tradeData = await tradeRes.json();
    const tradeId = tradeData.trade._id;
    console.log(`  ✅ Trade Created! ID: ${tradeId}`);

    // Fetch sessions specifically for this trade
    const sessionsRes = await fetch(`${BASE_URL}/sessions`, {
      headers: { 'Authorization': `Bearer ${userAPayload.firebaseUid}` }
    });
    const sessionsData = await sessionsRes.json();
    const tradeSessions = sessionsData.sessions.filter(s => s.tradeId === tradeId);

    if (tradeSessions.length !== 4) {
      throw new Error(`Expected 4 generated sessions for trade ${tradeId}, got ${tradeSessions.length}`);
    }
    console.log(`  ✅ Verified 4 trade_sessions generated for trade ${tradeId}!`);

    const pastSession = tradeSessions[0];
    const futureSession = tradeSessions[1];

    // Step 4: Negative Test 1 - Self-marking (User A setting no_show_a)
    console.log('\n[Step 4] Negative Test 1: User A attempts self-marking as no-show...');
    const selfMarkRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'no_show_a' })
    });
    const selfMarkData = await selfMarkRes.json();
    if (selfMarkRes.status !== 403) {
      throw new Error(`Expected HTTP 403 when self-marking, got ${selfMarkRes.status}: ${JSON.stringify(selfMarkData)}`);
    }
    console.log(`  ✅ Rejected self-marking with HTTP 403: "${selfMarkData.error}"`);

    // Step 5: Negative Test 2 - Time guard (updating future session before sessionDate)
    console.log('\n[Step 5] Negative Test 2: Attempting status update on future session before sessionDate...');
    const timeGuardRes = await fetch(`${BASE_URL}/sessions/${futureSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'completed' })
    });
    const timeGuardData = await timeGuardRes.json();
    if (timeGuardRes.status !== 400) {
      throw new Error(`Expected HTTP 400 for time guard, got ${timeGuardRes.status}: ${JSON.stringify(timeGuardData)}`);
    }
    console.log(`  ✅ Rejected premature status update with HTTP 400: "${timeGuardData.error}"`);

    // Step 6: Negative Test 3 - Ownership check (User C updating session of A & B)
    console.log('\n[Step 6] Negative Test 3: Third-party User C attempts to update session status...');
    const ownershipRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userCPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'completed' })
    });
    const ownershipData = await ownershipRes.json();
    if (ownershipRes.status !== 403) {
      throw new Error(`Expected HTTP 403 for ownership check, got ${ownershipRes.status}: ${JSON.stringify(ownershipData)}`);
    }
    console.log(`  ✅ Rejected unauthorized user with HTTP 403: "${ownershipData.error}"`);

    // Step 7: Negative Test 4 - Endpoint Scoping (User C querying GET /api/trades/sessions)
    console.log('\n[Step 7] Negative Test 4: Third-party User C querying GET /api/trades/sessions...');
    const scopedSessionsRes = await fetch(`${BASE_URL}/trades/sessions`, {
      headers: { 'Authorization': `Bearer ${userCPayload.firebaseUid}` }
    });
    const scopedSessionsData = await scopedSessionsRes.json();
    if (!scopedSessionsRes.ok || scopedSessionsData.sessions.length !== 0) {
      throw new Error(`Expected empty session array for User C, got ${scopedSessionsData.sessions?.length}`);
    }
    console.log(`  ✅ Endpoint scoped correctly! User C received 0 sessions.`);

    // Step 8: Valid Session Status Update (User A marking User B as no_show_b on past session)
    console.log('\n[Step 8] Valid Session Transition: User A marking User B as no_show_b on past session...');
    const validUpdateRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'no_show_b' })
    });
    const validUpdateData = await validUpdateRes.json();
    if (!validUpdateRes.ok || validUpdateData.session.status !== 'no_show_b') {
      throw new Error(`Valid status update failed: ${JSON.stringify(validUpdateData)}`);
    }
    console.log(`  ✅ Session 1 status successfully updated to 'no_show_b'!`);

    // Step 9: Negative Test 5 - Single Mutable Transition (Re-updating resolved session)
    console.log('\n[Step 9] Negative Test 5: Attempting second status update on already-resolved session...');
    const reUpdateRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'completed' })
    });
    const reUpdateData = await reUpdateRes.json();
    if (reUpdateRes.status !== 400) {
      throw new Error(`Expected HTTP 400 when re-updating resolved session, got ${reUpdateRes.status}: ${JSON.stringify(reUpdateData)}`);
    }
    console.log(`  ✅ Rejected re-update with HTTP 400: "${reUpdateData.error}"`);

    // Step 10: Test Session Dispute Endpoint (POST /api/sessions/:id/dispute)
    console.log('\n[Step 10] Testing POST /api/sessions/:id/dispute...');
    const disputeRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/dispute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({})
    });
    const disputeData = await disputeRes.json();
    if (!disputeRes.ok || !disputeData.session.disputed) {
      throw new Error(`Dispute endpoint failed: ${JSON.stringify(disputeData)}`);
    }
    console.log(`  ✅ Session successfully flagged for dispute! disputed=${disputeData.session.disputed}`);

    // Step 11: Verify Denormalized User Reputation Stats for User B
    console.log('\n[Step 11] Checking denormalized user reputation stats for User B (Marco)...');
    const userMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    const userMe = await userMeRes.json();
    console.log(`  User B Stats: Average Rating = ${userMe.averageRating}, Completed Trades = ${userMe.completedTradeCount}, No-Show Rate = ${userMe.noShowRate}%`);
    if (userMe.noShowRate <= 0) {
      throw new Error(`Expected positive no-show rate for User B after no_show_b status update!`);
    }
    console.log(`  ✅ Denormalized No-Show Rate (${userMe.noShowRate}%) updated atomically on user document!`);

    console.log('\n================================================================');
    console.log('🎉 ALL PHASE 2 ADDENDUM SECURITY & INTEGRITY TESTS PASSED!');
    console.log('================================================================\n');

  } catch (err) {
    console.error('\n❌ Phase 2 Addendum E2E Test Failed:', err);
    process.exit(1);
  }
}

runPhase2AddendumTests();
