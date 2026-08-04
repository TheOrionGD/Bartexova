import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { connectDb, getDb } from './db.js';
import './authMiddleware.js'; // Ensures Firebase Admin is initialized

const envPath = fs.existsSync('backend/.env') ? 'backend/.env' : '.env';
dotenv.config({ path: envPath });

export const MOCK_PROFILES = [
  {
    firebaseUid: 'mock_usr_sarah_101',
    name: 'Sarah Chen',
    email: 'sarah.chen@barterly.local',
    neighborhood: 'Downtown',
    bio: 'Passionate acoustic guitar player and native Spanish speaker. Excited to share music and learn web design or yoga!',
    skillsOffered: [
      { title: 'Guitar Lessons', category: 'Music' },
      { title: 'Spanish Conversation', category: 'Language' }
    ],
    skillsWanted: [
      { title: 'Web Design', category: 'Design' },
      { title: 'Yoga Class', category: 'Fitness' }
    ],
    averageRating: 4.9,
    completedTradeCount: 12,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    createdAt: new Date('2026-01-15')
  },
  {
    firebaseUid: 'mock_usr_marcus_102',
    name: 'Marcus Vance',
    email: 'marcus.vance@barterly.local',
    neighborhood: 'Midtown',
    bio: 'Senior UI/UX designer and frontend enthusiast. Looking for guitar lessons and home cooking sessions.',
    skillsOffered: [
      { title: 'Web Design', category: 'Design' },
      { title: 'Logo & Graphic Design', category: 'Design' }
    ],
    skillsWanted: [
      { title: 'Guitar Lessons', category: 'Music' },
      { title: 'Italian Cooking', category: 'Food' }
    ],
    averageRating: 5.0,
    completedTradeCount: 18,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    createdAt: new Date('2026-01-20')
  },
  {
    firebaseUid: 'mock_usr_elena_103',
    name: 'Elena Rostova',
    email: 'elena.rostova@barterly.local',
    neighborhood: 'Uptown',
    bio: 'Professional chef specializing in Italian & Mediterranean cuisine. Eager to swap cooking workshops for garden design & Spanish practice.',
    skillsOffered: [
      { title: 'Italian Cooking', category: 'Food' },
      { title: 'Baking Masterclass', category: 'Food' }
    ],
    skillsWanted: [
      { title: 'Organic Gardening', category: 'Gardening' },
      { title: 'Spanish Conversation', category: 'Language' }
    ],
    averageRating: 4.8,
    completedTradeCount: 9,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    createdAt: new Date('2026-02-01')
  },
  {
    firebaseUid: 'mock_usr_alex_104',
    name: 'Alex Rivera',
    email: 'alex.rivera@barterly.local',
    neighborhood: 'Westside',
    bio: 'Certified personal fitness trainer and outdoor photographer. Wanting to trade workout coaching for piano or French lessons.',
    skillsOffered: [
      { title: 'Personal Fitness Coaching', category: 'Fitness' },
      { title: 'Portrait Photography', category: 'Art' }
    ],
    skillsWanted: [
      { title: 'Piano Lessons', category: 'Music' },
      { title: 'French Conversation', category: 'Language' }
    ],
    averageRating: 4.9,
    completedTradeCount: 15,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    createdAt: new Date('2026-02-10')
  },
  {
    firebaseUid: 'mock_usr_maya_105',
    name: 'Maya Patel',
    email: 'maya.patel@barterly.local',
    neighborhood: 'Eastside',
    bio: 'Vinyasa yoga instructor and wellness coach. Looking to learn photography and web development basics.',
    skillsOffered: [
      { title: 'Yoga Class', category: 'Fitness' },
      { title: 'Meditation Coaching', category: 'Fitness' }
    ],
    skillsWanted: [
      { title: 'Portrait Photography', category: 'Art' },
      { title: 'Web Design', category: 'Design' }
    ],
    averageRating: 5.0,
    completedTradeCount: 14,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
    createdAt: new Date('2026-02-14')
  },
  {
    firebaseUid: 'mock_usr_david_106',
    name: 'David Miller',
    email: 'david.miller@barterly.local',
    neighborhood: 'Downtown',
    bio: 'Experienced home repair expert and woodworker. Trading plumbing & handyman services for personal fitness coaching.',
    skillsOffered: [
      { title: 'Plumbing Repair', category: 'Home' },
      { title: 'Custom Woodworking', category: 'Home' }
    ],
    skillsWanted: [
      { title: 'Personal Fitness Coaching', category: 'Fitness' },
      { title: 'Italian Cooking', category: 'Food' }
    ],
    averageRating: 4.7,
    completedTradeCount: 8,
    noShowRate: 0.0,
    emailVerified: true,
    phoneVerified: true,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    createdAt: new Date('2026-02-20')
  }
];

export async function clearFirebaseUsers() {
  if (!admin.apps || admin.apps.length === 0) {
    console.log('[Data Reset] Firebase Admin SDK is not initialized. Skipping Firebase Auth user purge.');
    return;
  }

  try {
    console.log('[Data Reset] Fetching list of users from Firebase Authentication...');
    let pageToken;
    let totalDeleted = 0;

    do {
      const listUsersResult = await admin.auth().listUsers(1000, pageToken);
      const uids = listUsersResult.users.map(u => u.uid);
      if (uids.length > 0) {
        const deleteResult = await admin.auth().deleteUsers(uids);
        totalDeleted += deleteResult.successCount;
        console.log(`[Data Reset] Deleted ${deleteResult.successCount} users from Firebase Auth (${deleteResult.failureCount} failed)`);
      }
      pageToken = listUsersResult.pageToken;
    } while (pageToken);

    console.log(`[Data Reset] Firebase Authentication purge complete! Deleted ${totalDeleted} total accounts.`);
  } catch (err) {
    console.warn(`[Data Reset] Error purging Firebase Authentication users: ${err.message}`);
  }
}

export async function resetDatabaseAndSeedMocks(seedMocks = true) {
  console.log('\n======================================================');
  console.log(`[Data Reset] Starting Full Database & Firebase Purge${seedMocks ? ' + Mock Seed' : ' (PURE PURGE - NO SEED)'}...`);
  console.log('======================================================\n');

  // 1. Purge Firebase Auth
  await clearFirebaseUsers();

  // 2. Clear MongoDB Collections
  const db = getDb();
  const collectionsToClear = ['users', 'trades', 'trade_sessions', 'reviews', 'messages', 'reports', 'otps'];
  for (const collName of collectionsToClear) {
    try {
      await db.collection(collName).deleteMany({});
      console.log(`[Data Reset] Cleared MongoDB collection: ${collName}`);
    } catch (e) {
      console.warn(`[Data Reset] Error clearing collection ${collName}: ${e.message}`);
    }
  }

  // 3. Seed Mock Profiles (Optional)
  if (seedMocks) {
    console.log(`[Data Reset] Inserting ${MOCK_PROFILES.length} realistic mock user profiles into MongoDB...`);
    for (const profile of MOCK_PROFILES) {
      await db.collection('users').insertOne({ ...profile });
    }
    console.log(`[Data Reset] Successfully seeded mock profiles!`);
  } else {
    console.log(`[Data Reset] Skipped seeding mock profiles. Database is now 100% empty!`);
  }

  // 4. Ensure MongoDB Indexes
  try {
    await db.collection('users').createIndex({ firebaseUid: 1 }, { unique: true });
    await db.collection('users').createIndex({ neighborhood: 1 });
    await db.collection('users').createIndex({ 'skillsOffered.category': 1 });
    await db.collection('users').createIndex({ 'skillsWanted.category': 1 });
    await db.collection('trades').createIndex({ userA: 1, userB: 1 });
    await db.collection('reviews').createIndex({ revieweeId: 1 });
    console.log(`[Data Reset] MongoDB indexes re-established!`);
  } catch (e) {
    console.warn(`[Data Reset] Index creation notice: ${e.message}`);
  }

  console.log('\n======================================================');
  console.log(`[Data Reset] SUCCESS: Data purge ${seedMocks ? '& mock profile seeding' : '(100% empty state)'} complete!`);
  console.log('======================================================\n');
}

// Execute directly if run as CLI script
if (process.argv[1] && process.argv[1].endsWith('resetDataAndSeedMocks.js')) {
  (async () => {
    await connectDb();
    const shouldSeed = !process.argv.includes('--no-seed') && !process.argv.includes('--pure');
    await resetDatabaseAndSeedMocks(shouldSeed);
    process.exit(0);
  })();
}
