import { findMatchingSkills, findTwoSidedMatches, findMultiPartyCycles } from './matchingEngine.js';

const TEST_PORT = process.env.PORT || 4000;
const BASE_URL = `http://localhost:${TEST_PORT}/api`;

async function runPhase3Tests() {
  try {
    console.log('\n================================================================');
    console.log(`🚀 RUNNING PHASE 3: FUZZY MATCHING & GRAPH CYCLE E2E TEST SUITE`);
    console.log(`   Base URL: ${BASE_URL}`);
    console.log('================================================================\n');

    // Unit test 1: fuzzy matching logic
    console.log('[Test 1] Testing normalized fuzzy matching logic...');
    const offered1 = [{ title: 'Guitar Lessons', category: 'Music' }];
    const wanted1 = [{ title: 'Guitar Tutoring', category: 'Music' }];
    const match1 = findMatchingSkills(offered1, wanted1);
    if (match1.length === 0 || match1[0].score !== 100) {
      throw new Error(`Fuzzy match failing on normalized titles: expected score 100, got ${JSON.stringify(match1)}`);
    }
    console.log('  ✅ Fuzzy match title normalization passed! (Guitar Lessons ↔ Guitar Tutoring)');

    // Unit test 2: category match fallback
    console.log('[Test 2] Testing category tag match fallback...');
    const offered2 = [{ title: 'Piano Practicing', category: 'Music' }];
    const wanted2 = [{ title: 'Violin Training', category: 'Music' }];
    const match2 = findMatchingSkills(offered2, wanted2);
    if (match2.length === 0 || match2[0].score !== 80) {
      throw new Error(`Fuzzy match failing on category tags: expected score 80, got ${JSON.stringify(match2)}`);
    }
    console.log('  ✅ Category tag match fallback passed! (Piano Practicing ↔ Violin Training)');

    // Step 1: Create 3 users that form a cycle
    const testId = Date.now().toString().slice(-6);
    console.log(`\n[Step 3] Syncing cycle users Elena, Marco, and Chloe (Test Run #${testId})...`);

    const userElena = {
      firebaseUid: `p3-uid-elena-${testId}`,
      name: 'Elena Rostova',
      email: `elena.p3.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'Piano teacher',
      skillsOffered: [{ title: 'Piano Lessons', category: 'Music' }],
      skillsWanted: [{ title: 'Web Design', category: 'Design' }]
    };

    const userMarco = {
      firebaseUid: `p3-uid-marco-${testId}`,
      name: 'Marco Vance',
      email: `marco.p3.${testId}@barterly.local`,
      neighborhood: 'Williamsburg',
      bio: 'UI/UX Designer',
      skillsOffered: [{ title: 'Web Design Help', category: 'Design' }],
      skillsWanted: [{ title: 'Yoga Tutoring', category: 'Fitness' }]
    };

    const userChloe = {
      firebaseUid: `p3-uid-chloe-${testId}`,
      name: 'Chloe Bennett',
      email: `chloe.p3.${testId}@barterly.local`,
      neighborhood: 'Bushwick',
      bio: 'Yoga Instructor',
      skillsOffered: [{ title: 'Yoga Class', category: 'Fitness' }],
      skillsWanted: [{ title: 'Piano Lessons', category: 'Music' }]
    };

    const resElena = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userElena) });
    const dataElena = await resElena.json();
    const resMarco = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userMarco) });
    const dataMarco = await resMarco.json();
    const resChloe = await fetch(`${BASE_URL}/auth/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(userChloe) });
    const dataChloe = await resChloe.json();

    if (!resElena.ok || !resMarco.ok || !resChloe.ok) {
      throw new Error('User sync failed for cycle test setup');
    }
    console.log('  ✅ 3-Way Cycle Users created.');

    // Step 2: Query matches for Elena and verify the 3-way cycle is detected
    console.log('\n[Step 4] Querying suggested matches for Elena (proposing cycle detection)...');
    const matchesRes = await fetch(`${BASE_URL}/matches`, {
      headers: { 'Authorization': `Bearer ${userElena.firebaseUid}` }
    });
    const matchesData = await matchesRes.json();

    if (!matchesRes.ok) {
      throw new Error(`Matches request failed: ${JSON.stringify(matchesData)}`);
    }

    console.log(`  matches count: ${matchesData.matches?.length || 0}`);
    console.log(`  chainMatches (loops) count: ${matchesData.chainMatches?.length || 0}`);

    const chains = matchesData.chainMatches || [];
    const threeWayCycle = chains.find(c => c.cycleType === 'THREE_PARTY_CYCLE');

    if (!threeWayCycle) {
      throw new Error(`E2E Cycle check failed: expected at least one THREE_PARTY_CYCLE, got none. Response: ${JSON.stringify(matchesData)}`);
    }

    console.log('  ✅ SUCCESS! 3-way trade chain loop discovered:');
    threeWayCycle.legs.forEach((leg, i) => {
      console.log(`     Leg #${i+1}: ${leg.fromUser.name} gives "${leg.skill.title}" to ${leg.toUser.name}`);
    });

    console.log('\n🎉 ALL PHASE 3 INTERACTION TESTS COMPLETED SUCCESSFULLY!\n');
    process.exit(0);

  } catch (err) {
    console.error('\n❌ TEST SUITE FAILURE:', err.message);
    process.exit(1);
  }
}

runPhase3Tests();
