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
      const googleEmail = user?.email || fallbackEmail;
      const displayName = user?.displayName || googleEmail?.split('@')[0] || 'Google Member';
      const uid = user?.uid;

      if (googleEmail) {
        const res = await api.googleFallback(googleEmail);
        return {
          user: { email: googleEmail, displayName, uid, photoURL: user?.photoUrl },
          token: res.token
        };
      }
    } catch (nativeErr) {
      console.warn('[Barterly Native Auth] Native Google sign-in failed or cancelled:', nativeErr);
      if (nativeErr.message?.includes('canceled') || nativeErr.code === '12501' || nativeErr.message?.includes('closed')) {
        throw new Error('Google Sign-In was cancelled.');
      }
      if (fallbackEmail) {
        const res = await api.googleFallback(fallbackEmail);
        return { user: res.user, token: res.token };
      }
    }
  }

  // 2. Strict Web Browser Popup Flow (Using browserPopupRedirectResolver to prohibit redirects)
  await initFirebaseFromBackend();
  if (auth && googleProvider && isInitialized) {
    try {
      // Force strict popup resolver so Firebase JS never auto-redirects
      const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      const token = await cred.user.getIdToken();
      const googleEmail = cred.user.email;
      if (googleEmail) {
        const res = await api.googleFallback(googleEmail);
        return { user: cred.user, token: res.token || token };
      }
      return { user: cred.user, token };
    } catch (popupErr) {
      console.warn('[Barterly Firebase] signInWithPopup error:', popupErr.message, popupErr.code);
      if (popupErr.code === 'auth/popup-closed-by-user' || popupErr.code === 'auth/cancelled-popup-request') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      
      // If mock mode, fallback email available, or storage partitioning error occurs:
      if (fallbackEmail) {
        console.log('[Barterly Firebase] Popup failed, using fallback email:', fallbackEmail);
        const res = await api.googleFallback(fallbackEmail);
        return { user: res.user, token: res.token };
      }

      // Signal caller to ask for email fallback
      throw new Error('MISSING_FALLBACK_EMAIL');
    }
  }

  // 3. Standalone Fallback Auth Mode
  const email = fallbackEmail || 'google.user@barterly.org';
  const res = await api.googleFallback(email);
  return { user: res.user, token: res.token };
}

export async function logoutUser() {
  if (auth && isInitialized) {
    await firebaseSignOut(auth);
  }
}
