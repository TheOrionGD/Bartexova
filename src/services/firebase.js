import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { api } from './api';

let app = null;
let auth = null;
let googleProvider = null;
let isInitialized = false;

export async function initFirebaseFromBackend() {
  if (isInitialized) return auth;
  try {
    const config = await api.getFirebaseConfig();
    if (config && config.apiKey) {
      app = initializeApp(config);
      auth = getAuth(app);
      googleProvider = new GoogleAuthProvider();
      isInitialized = true;
      console.log('[Barterly Firebase] Initialized dynamically from backend secret config');
    }
  } catch (err) {
    console.warn('[Barterly Firebase] Backend config fetch failed, using standalone fallback auth mode');
  }
  return auth;
}

export async function loginWithEmail(email, password) {
  await initFirebaseFromBackend();
  if (auth && isInitialized) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    return { user: cred.user, token };
  }
  // Standalone Dev / Demo fallback authentication
  const mockUid = 'usr_' + btoa(email).replace(/=/g, '').toLowerCase().substring(0, 12);
  return {
    user: { uid: mockUid, email, displayName: email.split('@')[0] },
    token: mockUid
  };
}

export async function registerWithEmail(email, password) {
  await initFirebaseFromBackend();
  if (auth && isInitialized) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    return { user: cred.user, token };
  }
  const mockUid = 'usr_' + btoa(email).replace(/=/g, '').toLowerCase().substring(0, 12);
  return {
    user: { uid: mockUid, email, displayName: email.split('@')[0] },
    token: mockUid
  };
}

export async function loginWithGoogle() {
  await initFirebaseFromBackend();
  if (auth && googleProvider && isInitialized) {
    const cred = await signInWithPopup(auth, googleProvider);
    const token = await cred.user.getIdToken();
    return { user: cred.user, token };
  }
  const email = 'google.user@barterly.org';
  const mockUid = 'usr_google_barterly_889';
  return {
    user: { uid: mockUid, email, displayName: 'Google User' },
    token: mockUid
  };
}

export async function logoutUser() {
  if (auth && isInitialized) {
    await firebaseSignOut(auth);
  }
}
