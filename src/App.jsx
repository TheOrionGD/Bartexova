import React, { useEffect } from 'react';
import { useStore } from './store/useStore';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import BrowsePage from './pages/BrowsePage';
import MatchesPage from './pages/MatchesPage';
import TradesPage from './pages/TradesPage';
import ProfilePage from './pages/ProfilePage';
import ChatModal from './components/ChatModal';
import ReviewModal from './components/ReviewModal';
import { initPushNotifications } from './services/notifications';
import { ShieldAlert, ExternalLink } from 'lucide-react';

export default function App() {
  const {
    token,
    userProfile,
    fetchCurrentUser,
    fetchMatches,
    fetchTrades,
    fetchSessions,
    activeTab,
    activeChatTrade,
    activeReviewTrade
  } = useStore();

  useEffect(() => {
    initPushNotifications();
  }, []);

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
      fetchMatches();
      fetchTrades();
      fetchSessions();
    }
  }, [token]);

  if (!token || !userProfile) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface font-body selection:bg-primary selection:text-white">
      {/* Top Header Navbar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 pb-12">
        {activeTab === 'browse' && <BrowsePage />}
        {activeTab === 'matches' && <MatchesPage />}
        {activeTab === 'trades' && <TradesPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </main>

      {/* Cross-Promo Card */}
      <footer className="bg-surface border-t-2 border-on-surface py-4 px-4 text-center text-xs text-secondary mt-auto">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-label font-bold text-on-surface">
            <span>BARTERLY</span>
            <span className="text-[10px] text-primary border border-primary px-1.5 rounded">Phase 2 - Scheduling & Reputation</span>
          </div>

          <div className="flex items-center gap-1 text-[11px] bg-red-50 text-red-900 px-3 py-1 rounded border border-red-200">
            <ShieldAlert className="w-3.5 h-3.5 text-primary" />
            <span>Looking for safety & emergency coordination?</span>
            <span className="font-bold underline cursor-pointer ml-1 inline-flex items-center gap-0.5">
              Check out Connify <ExternalLink className="w-3 h-3" />
            </span>
          </div>
        </div>
      </footer>

      {/* Global Modals */}
      {activeChatTrade && <ChatModal />}
      {activeReviewTrade && <ReviewModal />}
    </div>
  );
}
