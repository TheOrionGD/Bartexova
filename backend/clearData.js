import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { connectDb, getDb } from './db.js';
import './authMiddleware.js'; // Ensures Firebase Admin is initialized

const envPath = fs.existsSync('backend/.env') ? 'backend/.env' : '.env';
dotenv.config({ path: envPath });

export async function clearFirebaseUsers() {
  if (!admin.apps || admin.apps.length === 0) {
    console.log('[Data Clear] Firebase Admin SDK is not initialized. Skipping Firebase Auth user purge.');
    return;
  }

  try {
    console.log('[Data Clear] Fetching list of users from Firebase Authentication...');
    let pageToken;
    let totalDeleted = 0;

    do {
      const listUsersResult = await admin.auth().listUsers(1000, pageToken);
      const uids = listUsersResult.users.map(u => u.uid);
      if (uids.length > 0) {
        const deleteResult = await admin.auth().deleteUsers(uids);
        totalDeleted += deleteResult.successCount;
        console.log(`[Data Clear] Deleted ${deleteResult.successCount} users from Firebase Auth (${deleteResult.failureCount} failed)`);
      }
      pageToken = listUsersResult.pageToken;
    } while (pageToken);

    console.log(`[Data Clear] Firebase Authentication purge complete! Deleted ${totalDeleted} total accounts.`);
  } catch (err) {
    console.warn(`[Data Clear] Error purging Firebase Authentication users: ${err.message}`);
  }
}

export async function clearAllDatabaseAndFirebaseData() {
  console.log('\n======================================================');
  console.log('[Data Clear] Starting Complete Database & Firebase Data Purge...');
  console.log('======================================================\n');

  // 1. Purge Firebase Auth Users
  await clearFirebaseUsers();

  // 2. Clear MongoDB Collections
  const db = getDb();
  const collectionsToClear = ['users', 'trades', 'trade_sessions', 'reviews', 'messages', 'reports', 'otps'];
  for (const collName of collectionsToClear) {
    try {
      await db.collection(collName).deleteMany({});
      console.log(`[Data Clear] Cleared MongoDB collection: ${collName}`);
    } catch (e) {
      console.warn(`[Data Clear] Error clearing collection ${collName}: ${e.message}`);
    }
  }

  // 3. Re-establish MongoDB Indexes
  try {
    await db.collection('users').createIndex({ firebaseUid: 1 }, { unique: true });
    await db.collection('users').createIndex({ neighborhood: 1 });
    await db.collection('users').createIndex({ 'skillsOffered.category': 1 });
    await db.collection('users').createIndex({ 'skillsWanted.category': 1 });
    await db.collection('trades').createIndex({ userA: 1, userB: 1 });
    await db.collection('reviews').createIndex({ revieweeId: 1 });
    console.log(`[Data Clear] MongoDB indexes re-established!`);
  } catch (e) {
    console.warn(`[Data Clear] Index creation notice: ${e.message}`);
  }

  console.log('\n======================================================');
  console.log('[Data Clear] SUCCESS: All seed and user data completely removed!');
  console.log('======================================================\n');
}

// Execute directly if run as CLI script
if (process.argv[1] && process.argv[1].endsWith('clearData.js')) {
  (async () => {
    await connectDb();
    await clearAllDatabaseAndFirebaseData();
    process.exit(0);
  })();
}
