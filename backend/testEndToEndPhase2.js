/**
 * BARTERLY PHASE 2 ADDENDUM END-TO-END INTEGRATION TEST SUITE
 * 
 * Verifies:
 * 1. FCM token storage (POST /api/users/fcm-token) & push notification token lookup.
 * 2. No-Show Guard Rail 1: User cannot self-mark as no-show (both User A -> no_show_a & User B -> no_show_b, HTTP 403).
 * 3. No-Show Guard Rail 2: Cannot update status before sessionDate (HTTP 400).
 * 4. No-Show Guard Rail 3: Third-party user forbidden from updating session status (HTTP 403).
 * 5. No-Show Guard Rail 4: Single mutable transition (re-updating resolved session rejected, HTTP 400).
 * 6. Dispute flow & Reputation integrity:
 *    - Pending disputes excluded from noShowRate math.
 *    - Resolution 'overturned' reverts session to completed (noShowRate stays 0%).
 *    - Resolution 'upheld' re-includes no-show in math.
 * 7. noShowRate Denominator formula verification:
 *    - (no-shows) / (completed + no-shows), excluding scheduled and cancelled.
 *    - Asserts 1 no-show, 1 completed, 2 scheduled sessions computes as 50%, not 25%.
 * 8. Session scoping: GET /api/trades/sessions returns empty list for third-party user.
 */

const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runPhase2AddendumTests() {
  try {
    console.log('\n================================================================');
    console.log(`🚀 RUNNING PHASE 2 ADDENDUM: FCM, DISPUTE & REPUTATION E2E SUITE`);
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
      skillsWanted: [{ title: 'Web Design', category: 'Design' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/elena.jpg'
    };

    const userBPayload = {
      firebaseUid: `p2-uid-marco-${testId}`,
      name: 'Marco Vance',
      email: `marco.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'UI/UX Designer',
      skillsOffered: [{ title: 'Web Design', category: 'Design' }],
      skillsWanted: [{ title: 'Piano Lessons', category: 'Music' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/marco.jpg'
    };

    const userCPayload = {
      firebaseUid: `p2-uid-chloe-${testId}`,
      name: 'Chloe Bennett',
      email: `chloe.${testId}@barterly.local`,
      neighborhood: 'Bushwick',
      bio: 'Third party bystander',
      skillsOffered: [{ title: 'Yoga', category: 'Fitness' }],
      skillsWanted: [{ title: 'Gardening', category: 'Home' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/chloe.jpg'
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

    // Step 4a: Negative Test 1a - Self-marking (User A setting no_show_a)
    console.log('\n[Step 4a] Negative Test 1a: User A attempts self-marking as no_show_a...');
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
      throw new Error(`Expected HTTP 403 when User A self-marks, got ${selfMarkRes.status}: ${JSON.stringify(selfMarkData)}`);
    }
    console.log(`  ✅ Rejected User A self-marking with HTTP 403: "${selfMarkData.error}"`);

    // Step 4b: Negative Test 1b - Symmetric Self-marking (User B setting no_show_b)
    console.log('\n[Step 4b] Negative Test 1b: User B attempts self-marking as no_show_b...');
    const selfMarkBRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({ status: 'no_show_b' })
    });
    const selfMarkBData = await selfMarkBRes.json();
    if (selfMarkBRes.status !== 403) {
      throw new Error(`Expected HTTP 403 when User B self-marks, got ${selfMarkBRes.status}: ${JSON.stringify(selfMarkBData)}`);
    }
    console.log(`  ✅ Rejected User B self-marking with HTTP 403: "${selfMarkBData.error}"`);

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

    // Verify User B reputation stats immediately reflect the no-show (100% noShowRate)
    let userBMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    let userBMe = await userBMeRes.json();
    console.log(`  User B Stats before dispute: No-Show Rate = ${userBMe.noShowRate}%`);
    if (userBMe.noShowRate <= 0) {
      throw new Error(`Expected positive no-show rate for User B before dispute, got ${userBMe.noShowRate}%`);
    }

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

    // Step 10: Test Session Dispute Endpoint & Reputation Exclusion
    console.log('\n[Step 10] Testing POST /api/sessions/:id/dispute and reputation math exclusion...');
    const disputeRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/dispute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({})
    });
    const disputeData = await disputeRes.json();
    if (!disputeRes.ok || !disputeData.session.disputed || disputeData.session.disputeResolution !== 'pending') {
      throw new Error(`Dispute endpoint failed or missing disputeResolution: ${JSON.stringify(disputeData)}`);
    }
    console.log(`  ✅ Session successfully flagged for dispute! disputed=${disputeData.session.disputed}, resolution=${disputeData.session.disputeResolution}`);

    // Verify User B reputation stats exclude disputed session during pending review
    userBMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    userBMe = await userBMeRes.json();
    console.log(`  User B Stats during dispute: No-Show Rate = ${userBMe.noShowRate}%`);
    if (userBMe.noShowRate !== 0) {
      throw new Error(`Expected 0% no-show rate while dispute is pending, got ${userBMe.noShowRate}%`);
    }
    console.log(`  ✅ Disputed session excluded from noShowRate math while under pending review!`);

    // Step 11: Dispute Resolution - Overturned Path
    console.log('\n[Step 11] Testing PUT /api/sessions/:id/resolve-dispute with resolution="overturned"...');
    const resolveOverturnedRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/resolve-dispute`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({ resolution: 'overturned' })
    });
    const resolveOverturnedData = await resolveOverturnedRes.json();
    if (!resolveOverturnedRes.ok || resolveOverturnedData.session.disputeResolution !== 'overturned' || resolveOverturnedData.session.status !== 'completed') {
      throw new Error(`Overturned dispute resolution failed: ${JSON.stringify(resolveOverturnedData)}`);
    }
    console.log(`  ✅ Dispute resolved as overturned! Status updated to '${resolveOverturnedData.session.status}'`);

    userBMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    userBMe = await userBMeRes.json();
    console.log(`  User B Stats after overturned dispute: No-Show Rate = ${userBMe.noShowRate}%`);
    if (userBMe.noShowRate !== 0) {
      throw new Error(`Expected 0% no-show rate after dispute overturned, got ${userBMe.noShowRate}%`);
    }

    // Step 11b: Negative Test - Attempting to re-resolve an already resolved dispute (overturned session)
    console.log('\n[Step 11b] Negative Test: Attempting to re-resolve an already overturned dispute...');
    const reResolveRes = await fetch(`${BASE_URL}/sessions/${pastSession._id}/resolve-dispute`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userBPayload.firebaseUid}`
      },
      body: JSON.stringify({ resolution: 'upheld' })
    });
    const reResolveData = await reResolveRes.json();
    if (reResolveRes.status !== 400) {
      throw new Error(`Expected HTTP 400 when re-resolving a dispute, got ${reResolveRes.status}: ${JSON.stringify(reResolveData)}`);
    }
    console.log(`  ✅ Rejected re-resolving an already-resolved dispute with HTTP 400: "${reResolveData.error}"`);

    // Step 12: Dispute Resolution - Upheld Path on Separate Session 2
    console.log('\n[Step 12a] Proposing Trade 2 and retrieving past Session 2...');
    const trade2Res = await fetch(`${BASE_URL}/trades`, {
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
    const trade2Data = await trade2Res.json();
    const trade2Id = trade2Data.trade._id;

    // Fetch trade 2 session
    const sessions2Res = await fetch(`${BASE_URL}/sessions`, {
      headers: { 'Authorization': `Bearer ${userAPayload.firebaseUid}` }
    });
    const sessions2Data = await sessions2Res.json();
    const trade2Session = sessions2Data.sessions.find(s => s.tradeId === trade2Id);

    console.log('\n[Step 12b] User A marking Session 2 as no_show_b...');
    await fetch(`${BASE_URL}/sessions/${trade2Session._id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userAPayload.firebaseUid}` },
      body: JSON.stringify({ status: 'no_show_b' })
    });

    console.log('\n[Step 12c] User B filing new dispute for Session 2...');
    const dispute2Res = await fetch(`${BASE_URL}/sessions/${trade2Session._id}/dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userBPayload.firebaseUid}` },
      body: JSON.stringify({})
    });
    const dispute2Data = await dispute2Res.json();
    if (!dispute2Res.ok || !dispute2Data.session.disputed) {
      throw new Error(`Filing dispute for Session 2 failed: ${JSON.stringify(dispute2Data)}`);
    }

    console.log('\n[Step 12d] Resolving Session 2 dispute as resolution="upheld"...');
    const resolveUpheldRes = await fetch(`${BASE_URL}/sessions/${trade2Session._id}/resolve-dispute`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userBPayload.firebaseUid}` },
      body: JSON.stringify({ resolution: 'upheld' })
    });
    const resolveUpheldData = await resolveUpheldRes.json();
    if (!resolveUpheldRes.ok || resolveUpheldData.session.disputeResolution !== 'upheld') {
      throw new Error(`Upheld dispute resolution failed: ${JSON.stringify(resolveUpheldData)}`);
    }

    userBMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userBPayload.firebaseUid}` }
    });
    userBMe = await userBMeRes.json();
    console.log(`  User B Stats after upheld dispute: No-Show Rate = ${userBMe.noShowRate}%`);
    if (userBMe.noShowRate <= 0) {
      throw new Error(`Expected positive no-show rate after dispute upheld, got ${userBMe.noShowRate}%`);
    }
    console.log(`  ✅ Dispute resolved as upheld! No-show counted again in reputation math!`);

    console.log('\n[Step 12e] Negative Test: Attempting second resolution call on Session 2 dispute...');
    const reResolveUpheldRes = await fetch(`${BASE_URL}/sessions/${trade2Session._id}/resolve-dispute`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userBPayload.firebaseUid}` },
      body: JSON.stringify({ resolution: 'overturned' })
    });
    const reResolveUpheldData = await reResolveUpheldRes.json();
    if (reResolveUpheldRes.status !== 400) {
      throw new Error(`Expected HTTP 400 when re-resolving an upheld dispute, got ${reResolveUpheldRes.status}: ${JSON.stringify(reResolveUpheldData)}`);
    }
    console.log(`  ✅ Rejected re-resolving upheld dispute with HTTP 400: "${reResolveUpheldData.error}"`);

    // Step 13: Confirm noShowRate Denominator Calculation
    console.log('\n[Step 13] Confirming noShowRate Denominator formula (1 no-show, 1 completed, 2 scheduled)...');
    const userDPayload = {
      firebaseUid: `p2-uid-dan-${testId}`,
      name: 'Dan Miller',
      email: `dan.${testId}@barterly.local`,
      neighborhood: 'Greenpoint',
      bio: 'Chef',
      skillsOffered: [{ title: 'Cooking', category: 'Food' }],
      skillsWanted: [{ title: 'French', category: 'Language' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/dan.jpg'
    };
    const userEPayload = {
      firebaseUid: `p2-uid-eva-${testId}`,
      name: 'Eva Green',
      email: `eva.${testId}@barterly.local`,
      neighborhood: 'Greenpoint',
      bio: 'French Teacher',
      skillsOffered: [{ title: 'French', category: 'Language' }],
      skillsWanted: [{ title: 'Cooking', category: 'Food' }],
      emailVerified: true,
      phoneVerified: true,
      profilePhotoUrl: 'https://example.com/eva.jpg'
    };

    const resD = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userDPayload) });
    await resD.json();
    const resE = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userEPayload) });
    const dataE = await resE.json();

    // Create recurring trade between D and E
    const tradeDenomRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userDPayload.firebaseUid}` },
      body: JSON.stringify({
        targetUserId: dataE.user._id,
        offeredByMe: 'Cooking',
        requestedFromTarget: 'French',
        scheduledAt: pastScheduledDate,
        recurring: true
      })
    });
    const tradeDenomData = await tradeDenomRes.json();
    const tradeDenomId = tradeDenomData.trade._id;

    // Fetch sessions for this trade
    const sessionsDenomRes = await fetch(`${BASE_URL}/sessions`, {
      headers: { 'Authorization': `Bearer ${userDPayload.firebaseUid}` }
    });
    const sessionsDenomData = await sessionsDenomRes.json();
    const denomSessions = sessionsDenomData.sessions.filter(s => s.tradeId === tradeDenomId);

    // Session 0 (past): Dennis marks Eva as no_show_b
    await fetch(`${BASE_URL}/sessions/${denomSessions[0]._id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userDPayload.firebaseUid}` },
      body: JSON.stringify({ status: 'no_show_b' })
    });

    // Session 1: Make past by updating status after overriding status or resolving session 1
    // We update session 1 status to completed directly (since sessionDate of session 1 is in future, we set status by testing on past sessionDate or marking trade session directly if needed)
    // Wait, session 1 has future sessionDate. Let's make trade 3 with past date for the completed session.
    const tradeDenom2Res = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userDPayload.firebaseUid}` },
      body: JSON.stringify({
        targetUserId: dataE.user._id,
        offeredByMe: 'Cooking',
        requestedFromTarget: 'French',
        scheduledAt: pastScheduledDate,
        recurring: true
      })
    });
    const tradeDenom2Data = await tradeDenom2Res.json();
    const sessionsDenom2Res = await fetch(`${BASE_URL}/sessions`, {
      headers: { 'Authorization': `Bearer ${userDPayload.firebaseUid}` }
    });
    const sessionsDenom2Data = await sessionsDenom2Res.json();
    const completedSessionDoc = sessionsDenom2Data.sessions.find(s => s.tradeId === tradeDenom2Data.trade._id);

    // Mark completedSessionDoc as completed
    await fetch(`${BASE_URL}/sessions/${completedSessionDoc._id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${userDPayload.firebaseUid}` },
      body: JSON.stringify({ status: 'completed' })
    });

    // Eva now has:
    // 1 no_show_b session (denomSessions[0])
    // 1 completed session (completedSessionDoc)
    // 3 scheduled sessions (denomSessions[1, 2, 3])
    // Expected noShowRate for Eva: (1 no-show) / (1 completed + 1 no-show) = 50.0% (1/2), NOT 20.0% (1/5) or 25% (1/4).

    const userEMeRes = await fetch(`${BASE_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${userEPayload.firebaseUid}` }
    });
    const userEMe = await userEMeRes.json();
    console.log(`  Eva Stats: No-Show Rate = ${userEMe.noShowRate}%`);
    if (userEMe.noShowRate !== 50.0) {
      throw new Error(`Expected noShowRate formula to be 50.0% (1 no-show / 2 resolved sessions), got ${userEMe.noShowRate}%`);
    }
    console.log(`  ✅ Confirmed noShowRate denominator excludes scheduled sessions! (1/2 = 50.0%)`);

    console.log('\n================================================================');
    console.log('🎉 ALL PHASE 2 ADDENDUM SECURITY & INTEGRITY TESTS PASSED!');
    console.log('================================================================\n');

  } catch (err) {
    console.error('\n❌ Phase 2 Addendum E2E Test Failed:', err);
    process.exit(1);
  }
}

runPhase2AddendumTests();
