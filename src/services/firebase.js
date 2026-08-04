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
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const token = await cred.user.getIdToken();
      const googleEmail = cred.user.email;
      if (googleEmail) {
        const res = await api.googleFallback(googleEmail);
        return { user: cred.user, token: res.token || token };
      }
      return { user: cred.user, token };
    } catch (popupErr) {
      console.warn('[Barterly Firebase] signInWithPopup error:', popupErr.message);
      if (popupErr.code === 'auth/popup-closed-by-user' || popupErr.code === 'auth/cancelled-popup-request') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      // If mock mode active or fallback email provided
      if (fallbackEmail) {
        const res = await api.googleFallback(fallbackEmail);
        return { user: res.user, token: res.token };
      }
      throw popupErr;
    }
  }
  // Standalone fallback Google sign-in
  const email = fallbackEmail || 'google.user@barterly.org';
  const res = await api.googleFallback(email);
  return { user: res.user, token: res.token };
}

export async function logoutUser() {
  if (auth && isInitialized) {
    await firebaseSignOut(auth);
  }
}
