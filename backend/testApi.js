/**
 * Barterly API & Two-Sided Matching Engine Test Verification Script
 */
import { findTwoSidedMatches } from './matchingEngine.js';
import { userProfileSchema, tradeProposalSchema, reviewSchema } from './schemas.js';

console.log('--- BARTERLY MVP VERIFICATION SUITE ---');

// 1. Validate Schema Verification
console.log('\n[Test 1] Testing Zod Runtime Schemas...');
const validProfile = {
  firebaseUid: 'test-uid-101',
  name: 'Alice Johnson',
  email: 'alice@example.com',
  neighborhood: 'Downtown Brooklyn',
  bio: 'Software engineer & guitar hobbyist',
  skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
  skillsWanted: [{ title: 'Spanish Practice', category: 'Languages' }]
};

const profileResult = userProfileSchema.safeParse(validProfile);
if (!profileResult.success) {
  console.error('❌ User profile schema validation failed:', profileResult.error);
  process.exit(1);
} else {
  console.log('✅ User profile schema validated successfully.');
}

// 2. Validate Two-Sided Reciprocal Match Engine
console.log('\n[Test 2] Testing Two-Sided Reciprocal Match Detection Algorithm...');

const userA = {
  _id: 'user-a-id',
  name: 'Alice Johnson',
  neighborhood: 'Downtown Brooklyn',
  skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
  skillsWanted: [{ title: 'Spanish Practice', category: 'Languages' }]
};

const userB_Reciprocal = {
  _id: 'user-b-id',
  name: 'Bernardo Silva',
  neighborhood: 'Downtown Brooklyn',
  skillsOffered: [{ title: 'Spanish Practice', category: 'Languages' }],
  skillsWanted: [{ title: 'Guitar Lessons', category: 'Music' }]
};

const userC_OneSidedOnly = {
  _id: 'user-c-id',
  name: 'Charlie Davis',
  neighborhood: 'Queens',
  skillsOffered: [{ title: 'Guitar Lessons', category: 'Music' }],
  skillsWanted: [{ title: 'Cooking Class', category: 'Culinary' }]
};

const allUsers = [userA, userB_Reciprocal, userC_OneSidedOnly];

const matchesForA = findTwoSidedMatches(userA, allUsers);

console.log(`Computed ${matchesForA.length} match(es) for User A (${userA.name}):`);
matchesForA.forEach(m => {
  console.log(` -> Matched with: ${m.matchedUser.name}`);
  console.log(`    You Offer: ${m.youOffer.title} ↔ They Want: ${m.theyWant.title}`);
  console.log(`    They Offer: ${m.theyOffer.title} ↔ You Want: ${m.youWant.title}`);
  console.log(`    Match Type: ${m.matchType} (${m.matchPercentage}%)`);
});

if (matchesForA.length === 1 && matchesForA[0].matchedUser._id === 'user-b-id') {
  console.log('✅ Two-Sided Match Engine correctly surfaced User B and excluded non-reciprocal User C!');
} else {
  console.error('❌ Two-Sided Match Engine test failed!');
  process.exit(1);
}

// 3. Trade & Review Schema Verification
console.log('\n[Test 3] Testing Trade Proposal & Review Schemas...');
const validTrade = {
  targetUserId: 'user-b-id',
  offeredByMe: 'Guitar Lessons',
  requestedFromTarget: 'Spanish Practice'
};
const tradeResult = tradeProposalSchema.safeParse(validTrade);
if (tradeResult.success) {
  console.log('✅ Trade proposal schema validated successfully.');
} else {
  console.error('❌ Trade proposal schema validation failed!');
  process.exit(1);
}

const validReview = {
  tradeId: 'trade-99',
  revieweeId: 'user-b-id',
  rating: 5,
  comment: 'Amazing Spanish practice session! Very patient.'
};
const reviewResult = reviewSchema.safeParse(validReview);
if (reviewResult.success) {
  console.log('✅ Review schema validated successfully.');
} else {
  console.error('❌ Review schema validation failed!');
  process.exit(1);
}

console.log('\n🎉 ALL BACKEND LOGIC VERIFICATION TESTS PASSED SUCCESSFULLY!\n');
