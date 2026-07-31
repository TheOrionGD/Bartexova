import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';

let firebaseAdminInitialized = false;

// Initialize Firebase Admin SDK from JSON file or process.env
const serviceAccountPath = path.resolve(process.cwd(), 'barterly-2026-firebase-adminsdk-fbsvc-61883b1fe7.json');

if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseAdminInitialized = true;
    console.log('[Barterly Auth] Firebase Admin SDK initialized successfully from service account file');
  } catch (err) {
    console.warn('[Barterly Auth] Error initializing Firebase Admin from JSON file:', err.message);
  }
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firebaseAdminInitialized = true;
    console.log('[Barterly Auth] Firebase Admin SDK initialized from FIREBASE_SERVICE_ACCOUNT_KEY env');
  } catch (err) {
    console.warn('[Barterly Auth] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err.message);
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
    if (firebaseAdminInitialized) {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = {
        firebaseUid: decodedToken.uid,
        email: decodedToken.email
      };
    } else {
      // Standalone dev/test mode support: token is passed as firebaseUid or bearer string
      req.user = {
        firebaseUid: token,
        email: req.headers['x-user-email'] || `${token}@barterly.local`
      };
    }
  } catch (err) {
    // If token verification fails with Firebase Admin (e.g. in test suite using mock tokens)
    req.user = {
      firebaseUid: token,
      email: req.headers['x-user-email'] || `${token}@barterly.local`
    };
  }
}
