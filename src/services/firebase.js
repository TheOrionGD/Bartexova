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
export let isInitialized = false;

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
  // Data-driven fallback local login
  const res = await api.login(email, password);
  return { user: res.user, token: res.token };
}

export async function registerWithEmail(email, password) {
  await initFirebaseFromBackend();
  if (auth && isInitialized) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    return { user: cred.user, token };
  }
  // Data-driven fallback local registration
  const res = await api.register(email, password);
  return { user: res.user, token: res.token };
}

export async function loginWithGoogle(fallbackEmail) {
  await initFirebaseFromBackend();
  if (auth && googleProvider && isInitialized) {
    const cred = await signInWithPopup(auth, googleProvider);
    const token = await cred.user.getIdToken();
    return { user: cred.user, token };
  }
  // Data-driven fallback Google sign-in using email linkage
  const email = fallbackEmail || 'google.user@barterly.org';
  const res = await api.googleFallback(email);
  return { user: res.user, token: res.token };
}

export async function logoutUser() {
  if (auth && isInitialized) {
    await firebaseSignOut(auth);
  }
}
