import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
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
      googleProvider.setCustomParameters({ prompt: 'select_account' });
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
  // 1. Native Mobile Capacitor Device Flow (Google Play Services overlay)
  if (Capacitor.isNativePlatform()) {
    try {
      console.log('[Barterly Auth] Attempting native Capacitor Google Auth...');
      const result = await FirebaseAuthentication.signInWithGoogle();
      const user = result?.user;
      const googleEmail = user?.email;
      if (googleEmail) {
        const res = await api.googleFallback(googleEmail);
        return {
          user: { email: googleEmail, displayName: user?.displayName || googleEmail.split('@')[0], uid: user?.uid, photoURL: user?.photoUrl },
          token: res.token
        };
      }
      throw new Error('Google Sign-In failed to retrieve a verified email address.');
    } catch (nativeErr) {
      console.warn('[Barterly Native Auth] Native Google sign-in failed or cancelled:', nativeErr);
      throw new Error(nativeErr.message || 'Google Sign-In was cancelled or failed.');
    }
  }

  // 2. Strict Web Browser Popup Flow
  await initFirebaseFromBackend();
  if (auth && googleProvider && isInitialized) {
    try {
      const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      const token = await cred.user.getIdToken();
      const googleEmail = cred.user.email;
      if (googleEmail) {
        const res = await api.googleFallback(googleEmail);
        return { user: cred.user, token: res.token || token };
      }
      throw new Error('No verified email returned from Google authentication.');
    } catch (popupErr) {
      console.warn('[Barterly Firebase] signInWithPopup error:', popupErr.message, popupErr.code);
      if (popupErr.code === 'auth/popup-closed-by-user' || popupErr.code === 'auth/cancelled-popup-request') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      if (popupErr.code === 'auth/unauthorized-domain') {
        throw new Error('This domain is not authorized for Google Sign-In in Firebase Console. Please use Email + OTP login.');
      }
      throw new Error(`Google Sign-In popup error (${popupErr.code || popupErr.message}). Please use Email + OTP code login!`);
    }
  }

  throw new Error('Google Authentication service is unavailable. Please sign in with Email + 7-Digit OTP code!');
}

export async function logoutUser() {
  if (auth && isInitialized) {
    await firebaseSignOut(auth);
  }
}
