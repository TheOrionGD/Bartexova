import React, { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import PageTransition from './components/PageTransition';
import SplashScreen from './components/SplashScreen';
import LoadingScreen from './components/LoadingScreen';
import NotificationToast from './components/NotificationToast';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ChatModal from './components/ChatModal';
import ReviewModal from './components/ReviewModal';
import RewardAnimation from './components/RewardAnimation';
import { initPushNotifications } from './services/notifications';
import CinematicParticleCanvas from './CinematicParticleCanvas';

import { syncStatusBarTheme, initNativeKeyboard } from './services/nativeUX';

export default function App() {
  const {
    theme,
    token,
    userProfile,
    loading,
    fetchCurrentUser,
    fetchMatches,
    fetchTrades,
    fetchSessions,
    activeTab,
    activeChatTrade,
    activeReviewTrade
  } = useStore();

  // Flow states: 'splash' | 'landing' | 'auth' | 'app'
  const [appFlow, setAppFlow] = useState('splash');

  useEffect(() => {
    document.documentElement.classList.add('dark');
    syncStatusBarTheme('dark');
  }, []);

  useEffect(() => {
    initPushNotifications();
    initNativeKeyboard();
  }, []);

  useEffect(() => {
    if (token) {
      fetchCurrentUser().then(success => {
        if (success) {
          fetchMatches();
          fetchTrades();
          fetchSessions();
        } else {
          setAppFlow('auth');
        }
      });
    }
  }, [token, fetchCurrentUser, fetchMatches, fetchTrades, fetchSessions]);

  // After splash: if already logged in skip landing
  const handleSplashDone = () => {
    if (token && userProfile) {
      setAppFlow('app');
    } else if (token) {
      // Token exists but profile not loaded yet — go to app (will handle inside)
      setAppFlow('app');
    } else {
      setAppFlow('landing');
    }
  };

  // After landing CTA: go to auth
  const handleGetStarted = () => setAppFlow('auth');

  // When auth succeeds: token+profile are set in store, go to app
  useEffect(() => {
    if (token && userProfile && appFlow === 'auth') {
      setAppFlow('app');
    }
  }, [token, userProfile, appFlow]);

  // When logged out (token cleared while in app), return to landing page
  useEffect(() => {
    if (!token && appFlow === 'app') {
      setAppFlow('landing');
    }
  }, [token, appFlow]);

  return (
    <>
      {/* Global Cinematic Monochrome 3D Particle Canvas */}
      <CinematicParticleCanvas />

      {/* Real-time In-App Notification Toast Banner */}
      <NotificationToast />

      {/* Global Reward Animation Overlay */}
      <RewardAnimation />

      {/* Backend Hydration Gate Loader: hold loading screen while logged-in profile loads */}
      {token && !userProfile && loading && (
        <LoadingScreen message="Connecting to Bartexova network & loading your profile..." />
      )}

      {/* Splash — always rendered initially, fades away */}
      {appFlow === 'splash' && (
        <SplashScreen onDone={handleSplashDone} />
      )}

      {/* Landing page */}
      {appFlow === 'landing' && (
        <LandingPage onGetStarted={handleGetStarted} />
      )}

      {/* Auth / Onboarding */}
      {appFlow === 'auth' && (
        <AuthPage onAuthSuccess={() => setAppFlow('app')} />
      )}

      {/* Main App Shell */}
      {appFlow === 'app' && (
        <div className="relative z-10 min-h-screen min-h-[100dvh] w-full max-w-full flex flex-col bg-transparent text-on-surface font-body selection:bg-primary selection:text-white overflow-x-hidden">
          {/* Top Header Navbar */}
          <Navbar />

          {/* Main Content Area — card-push transitions */}
          <main className="flex-1 flex flex-col">
            <PageTransition activeTab={activeTab} />
          </main>

          {/* Bottom Floating Navigation */}
          <BottomNav />

          {/* Footer */}
          <footer className="bg-surface border-t-2 border-on-surface py-4 px-4 text-center text-xs text-secondary pb-24 sm:pb-6">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-label font-bold text-on-surface">
                <span>BARTEXOVA</span>
              </div>
            </div>
          </footer>

          {/* Global Modals */}
          {activeChatTrade && <ChatModal />}
          {activeReviewTrade && <ReviewModal />}
        </div>
      )}
    </>
  );
}
