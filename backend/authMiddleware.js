import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

let firebaseAdminInitialized = false;

// Initialize Firebase Admin SDK from JSON file or process.env
const serviceAccountPath = path.resolve(process.cwd(), 'keys', 'bartexova-2026-firebase-adminsdk-fbsvc-61883b1fe7.json');

if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseAdminInitialized = true;
    console.log('[Bartexova Auth] Firebase Admin SDK initialized successfully from service account file');
  } catch (err) {
    console.warn('[Bartexova Auth] Error initializing Firebase Admin from JSON file:', err.message);
  }
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
  try {
    // Render (and many other platforms) double-escape \n in env vars when pasted via the UI.
    // The Firebase private_key field contains literal \n sequences that must be real newlines.
    // We restore them here before parsing so JSON.parse succeeds.
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY.replace(/\\n/g, '\n');
    const serviceAccount = JSON.parse(raw);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseAdminInitialized = true;
    console.log('[Bartexova Auth] Firebase Admin SDK initialized from FIREBASE_SERVICE_ACCOUNT_KEY env');
  } catch (err) {
    console.warn('[Bartexova Auth] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err.message);
  }
}

export async function verifyAuthToken(req, reply) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({ error: 'Unauthorized: Missing or invalid Authorization header' });
    return;
  }

  const token = authHeader.split('Bearer ')[1].trim();

  if (!token) {
    reply.status(401).send({ error: 'Unauthorized: Token is empty' });
    return;
  }

  try {
    if (firebaseAdminInitialized && !token.startsWith('local_usr_')) {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = {
        firebaseUid: decodedToken.uid,
        email: decodedToken.email
      };
    } else {
      // Local Database Auth Fallback
      const { getDb } = await import('./db.js');
      const db = getDb();
      const user = await db.collection('users').findOne({ firebaseUid: token });
      if (user) {
        req.user = {
          firebaseUid: user.firebaseUid,
          email: user.email
        };
      } else {
        req.user = {
          firebaseUid: token,
          email: req.headers['x-user-email'] || `${token}@bartexova.local`
        };
      }
    }
  } catch {
    // Attempt local database match as fallback
    try {
      const { getDb } = await import('./db.js');
      const db = getDb();
      const user = await db.collection('users').findOne({ firebaseUid: token });
      if (user) {
        req.user = {
          firebaseUid: user.firebaseUid,
          email: user.email
        };
      } else {
        req.user = {
          firebaseUid: token,
          email: req.headers['x-user-email'] || `${token}@bartexova.local`
        };
      }
    } catch {
      req.user = {
        firebaseUid: token,
        email: req.headers['x-user-email'] || `${token}@bartexova.local`
      };
    }
  }
}
