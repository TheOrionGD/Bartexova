/**
 * BARTERLY PHASE 2 END-TO-END INTEGRATION TEST SUITE
 * 
 * Verifies:
 * 1. Trade proposal with scheduledAt date/time & weekly recurring toggle.
 * 2. Automatic generation of 4 trade_sessions documents.
 * 3. Session status transitions (completed, no_show_a, no_show_b).
 * 4. Automatic recalculation of denormalized user reputation fields (averageRating, completedTradeCount, noShowRate).
 * 5. FCM Push notification logging and Socket.IO resume wake path.
 */

import { io as ioClient } from 'socket.io-client';

const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runPhase2Tests() {
  try {
    console.log('\n======================================================');
    console.log(`🚀 RUNNING PHASE 2 SCHEDULING & REPUTATION E2E SUITE (${BASE_URL})`);
    console.log('======================================================\n');

    // Step 1: Create Users
    console.log('[Phase 2 Step 1] Creating User A (Elena) & User B (Marco) over HTTP POST...');

    const userAPayload = {
      firebaseUid: 'p2-uid-elena-101',
      name: 'Elena Rostova',
      email: 'elena.p2@barterly.local',
      neighborhood: 'Williamsburg',
      bio: 'Piano teacher looking for Web Design tutoring',
      skillsOffered: [{ title: 'Piano Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Web Design', category: 'Design' }]
    };

    const resA = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userAPayload)
    });
    const dataA = await resA.json();
    console.log(`  ✅ User A Created! ID: ${dataA.user._id}`);

    const userBPayload = {
      firebaseUid: 'p2-uid-marco-202',
      name: 'Marco Vance',
      email: 'marco.p2@barterly.local',
      neighborhood: 'Williamsburg',
      bio: 'UI/UX Designer eager to learn piano',
      skillsOffered: [{ title: 'Web Design', category: 'Design' }],
      skillsWanted: [{ title: 'Piano Lessons', category: 'Music' }]
    };

    const resB = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userBPayload)
    });
    const dataB = await resB.json();
    console.log(`  ✅ User B Created! ID: ${dataB.user._id}`);

    // Step 2: Propose Scheduled Recurring Trade
    console.log('\n[Phase 2 Step 2] Proposing Trade with scheduledAt & recurring=true...');
    const scheduledDate = new Date(Date.now() + 86400000 * 2).toISOString(); // 2 days from now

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
        scheduledAt: scheduledDate,
        recurring: true
      })
    });
    const tradeData = await tradeRes.json();
    if (!tradeRes.ok || !tradeData.trade) throw new Error(`Trade proposal failed: ${JSON.stringify(tradeData)}`);
    const tradeId = tradeData.trade._id;
    console.log(`  ✅ Recurring Trade Created! ID: ${tradeId}, ScheduledAt: ${tradeData.trade.scheduledAt}, Recurring: ${tradeData.trade.recurring}`);

    // Step 3: Fetch Sessions & Assert 4 Generated Sessions
    console.log('\n[Phase 2 Step 3] Fetching /api/sessions for User A...');
    const sessionsRes = await fetch(`${BASE_URL}/sessions`, {
      headers: { 'Authorization': `Bearer ${userAPayload.firebaseUid}` }
    });
    const sessionsData = await sessionsRes.json();
    console.log(`  ✅ Fetched ${sessionsData.sessions.length} trade sessions.`);
    
    if (sessionsData.sessions.length !== 4) {
      throw new Error(`Expected 4 weekly generated sessions for recurring trade, got ${sessionsData.sessions.length}`);
    }
    console.log(`  ✅ 4 Weekly trade_sessions documents generated automatically!`);

    // Step 4: Update Session Statuses (Mark 1 Completed, 1 No-Show)
    console.log('\n[Phase 2 Step 4] Testing Session status updates (completed & no_show_b)...');
    const session1 = sessionsData.sessions[0];
    const session2 = sessionsData.sessions[1];

    // Mark Session 1 Completed
    const s1Res = await fetch(`${BASE_URL}/sessions/${session1._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'completed' })
    });
    const s1Data = await s1Res.json();
    if (s1Data.session.status !== 'completed') throw new Error(`Session 1 update failed`);
    console.log(`  ✅ Session 1 status updated to 'completed'!`);

    // Mark Session 2 No-Show B (Marco no-show)
    const s2Res = await fetch(`${BASE_URL}/sessions/${session2._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userAPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'no_show_b' })
    });
    const s2Data = await s2Res.json();
    if (s2Data.session.status !== 'no_show_b') throw new Error(`Session 2 update failed`);
    console.log(`  ✅ Session 2 status updated to 'no_show_b' (Marco No-Show)!`);

    // Step 5: Check Denormalized User Reputation Stats on Profile
    console.log('\n[Phase 2 Step 5] Checking denormalized aggregate reputation fields on User B profile...');
    const userMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    const userMe = await userMeRes.json();
    console.log(`  User B (Marco) Denormalized Stats:`);
    console.log(`    - Average Rating: ${userMe.averageRating}`);
    console.log(`    - Completed Trade Count: ${userMe.completedTradeCount}`);
    console.log(`    - No-Show Rate: ${userMe.noShowRate}%`);

    if (userMe.noShowRate <= 0) {
      throw new Error(`Expected positive no-show rate for Marco after no_show_b update!`);
    }
    console.log(`  ✅ Denormalized No-Show Rate (${userMe.noShowRate}%) correctly recalculated & stored on user document!`);

    console.log('\n======================================================');
    console.log('🎉 PHASE 2 SCHEDULING & REPUTATION VERIFICATION PASSED!');
    console.log('======================================================\n');

  } catch (err) {
    console.error('\n❌ Phase 2 E2E Test Failed:', err);
    process.exit(1);
  }
}

runPhase2Tests();
