const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runPhase4Tests() {
  try {
    console.log('\n================================================================');
    console.log(`🚀 RUNNING PHASE 4: TRUST & SAFETY LAYER E2E TEST SUITE`);
    console.log(`   Base URL: ${BASE_URL}`);
    console.log('================================================================\n');

    const testId = Date.now().toString().slice(-6);

    // Step 1: Create incomplete profile users
    console.log('[Step 1] Creating incomplete profile users...');
    const userElena = {
      firebaseUid: `p4-uid-elena-${testId}`,
      name: 'Elena Rostova',
      email: `elena.p4.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: '', // Empty bio -> incomplete profile
      skillsOffered: [], // Empty skills -> incomplete profile
      emailVerified: false // Unverified
    };

    const userMarco = {
      firebaseUid: `p4-uid-marco-${testId}`,
      name: 'Marco Vance',
      email: `marco.p4.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'Designer',
      skillsOffered: [{ title: 'Design Class', category: 'Design' }],
      emailVerified: true,
      profilePhotoUrl: 'https://example.com/photo.jpg'
    };

    const resElena = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userElena)
    });
    const dataElena = await resElena.json();
    const elenaId = dataElena.user._id;

    const resMarco = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userMarco)
    });
    const dataMarco = await resMarco.json();
    const marcoId = dataMarco.user._id;

    console.log(`  ✅ Elena ID: ${elenaId}, Marco ID: ${marcoId}`);

    // Step 2: Propose trade (should fail with HTTP 403 since Elena is unverified & incomplete)
    console.log('\n[Step 2] Testing trade gating on incomplete/unverified proposer...');
    const failProposalRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userElena.firebaseUid}`
      },
      body: JSON.stringify({
        targetUserId: marcoId,
        offeredByMe: 'Piano Lessons',
        requestedFromTarget: 'Design Class'
      })
    });
    const failData = await failProposalRes.json();
    if (failProposalRes.status !== 403) {
      throw new Error(`Expected HTTP 403 for blocked trade gating, got ${failProposalRes.status}: ${JSON.stringify(failData)}`);
    }
    console.log(`  ✅ Trade proposal correctly blocked! Error message: "${failData.error}"`);

    // Step 3: Upgrade Elena's profile to complete & verified
    console.log('\n[Step 3] Upgrading Elena\'s profile to verified & complete...');
    const completeElena = {
      ...userElena,
      bio: 'Piano teacher',
      skillsOffered: [{ title: 'Piano Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Design Class', category: 'Design' }],
      profilePhotoUrl: 'https://example.com/elena.jpg',
      emailVerified: true
    };
    const syncRes = await fetch(`${BASE_URL}/auth/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(completeElena)
    });
    if (!syncRes.ok) {
      throw new Error(`Failed to update Elena profile: ${await syncRes.text()}`);
    }
    console.log('  ✅ Elena profile verified & complete.');

    // Step 4: Propose trade again (should now succeed)
    console.log('\n[Step 4] Proposing trade again with complete & verified profiles...');
    const successProposalRes = await fetch(`${BASE_URL}/trades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userElena.firebaseUid}`
      },
      body: JSON.stringify({
        targetUserId: marcoId,
        offeredByMe: 'Piano Lessons',
        requestedFromTarget: 'Design Class'
      })
    });
    const successData = await successProposalRes.json();
    if (!successProposalRes.ok) {
      throw new Error(`Expected trade proposal to succeed, failed with status ${successProposalRes.status}: ${JSON.stringify(successData)}`);
    }
    console.log(`  ✅ Trade successfully proposed! Trade ID: ${successData.trade._id}`);

    // Step 5: Test Blocking Mutual Exclusion
    console.log('\n[Step 5] Testing Blocking Mutual Exclusion...');
    
    // First, verify Marco is returned in Elena's browse results
    let browseRes = await fetch(`${BASE_URL}/browse`, {
      headers: { 'Authorization': `Bearer ${userElena.firebaseUid}` }
    });
    let browseData = await browseRes.json();
    let marcoInBrowse = browseData.users.some(u => u._id === marcoId);
    if (!marcoInBrowse) {
      throw new Error('Expected Marco to be present in Elena\'s browse results initially');
    }

    // Elena blocks Marco
    console.log('  Elena blocks Marco...');
    const blockRes = await fetch(`${BASE_URL}/users/${marcoId}/block`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${userElena.firebaseUid}` }
    });
    if (!blockRes.ok) {
      throw new Error(`Block user request failed: ${await blockRes.text()}`);
    }

    // Verify Marco is no longer in Elena's browse results
    browseRes = await fetch(`${BASE_URL}/browse`, {
      headers: { 'Authorization': `Bearer ${userElena.firebaseUid}` }
    });
    browseData = await browseRes.json();
    marcoInBrowse = browseData.users.some(u => u._id === marcoId);
    if (marcoInBrowse) {
      throw new Error('E2E Block check failed: Marco is still visible in Elena\'s browse after block');
    }
    console.log('  ✅ Marco correctly excluded from Elena\'s browse results.');

    // Verify Elena is also excluded from Marco's browse results (mutual block)
    browseRes = await fetch(`${BASE_URL}/browse`, {
      headers: { 'Authorization': `Bearer ${userMarco.firebaseUid}` }
    });
    browseData = await browseRes.json();
    let elenaInBrowse = browseData.users.some(u => u._id === elenaId);
    if (elenaInBrowse) {
      throw new Error('E2E Block check failed: Elena is still visible in Marco\'s browse after block (mutual exclusion violation)');
    }
    console.log('  ✅ Elena correctly excluded from Marco\'s browse results (mutual exclusion).');

    // Step 6: Test User Report Endpoint
    console.log('\n[Step 6] Testing User Report endpoint...');
    const reportPayload = {
      reason: 'inappropriate_content',
      description: 'Offered fake design classes'
    };
    const reportRes = await fetch(`${BASE_URL}/users/${marcoId}/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userElena.firebaseUid}`
      },
      body: JSON.stringify(reportPayload)
    });
    const reportData = await reportRes.json();
    if (!reportRes.ok || reportData.report.reason !== 'inappropriate_content') {
      throw new Error(`Expected report submission to succeed, got: ${JSON.stringify(reportData)}`);
    }
    console.log(`  ✅ Report recorded successfully. Report ID: ${reportData.report._id}`);

    console.log('\n🎉 ALL PHASE 4 TRUST & SAFETY TESTS COMPLETED SUCCESSFULLY!\n');
    process.exit(0);

  } catch (err) {
    console.error('\n❌ TEST SUITE FAILURE:', err.message);
    process.exit(1);
  }
}

runPhase4Tests();
