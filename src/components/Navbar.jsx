import React from 'react';
import { useStore } from '../store/useStore';
import { Repeat, Sparkles, MessageSquare, User, LogOut, Compass } from 'lucide-react';

export default function Navbar() {
  const { activeTab, setActiveTab, matches, trades, userProfile, logout } = useStore();

  const activeTradesCount = trades.filter(t => t.status === 'proposed' || t.status === 'accepted').length;

  return (
    <header className="sticky top-0 z-40 bg-surface border-b-2 border-on-surface shadow-sm">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab('browse')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-9 h-9 bg-primary text-white flex items-center justify-center rounded-btn border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b] group-hover:translate-y-[-1px] transition-transform">
            <Repeat className="w-5 h-5 font-bold" />
          </div>
          <div>
            <span className="font-headline font-extrabold text-xl tracking-tight text-on-surface">
              BARTER<span className="text-primary">LY</span>
            </span>
            <span className="block text-[9px] font-label text-secondary uppercase tracking-widest leading-none">
              Direct Skill Swapping
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        {userProfile && (
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab('browse')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-btn font-label text-xs sm:text-sm font-bold border-2 transition-all ${
                activeTab === 'browse'
                  ? 'bg-on-surface text-white border-on-surface shadow-[2px_2px_0px_#b60100]'
                  : 'bg-white text-on-surface border-transparent hover:border-on-surface'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span className="hidden sm:inline">Browse</span>
            </button>

            <button
              onClick={() => setActiveTab('matches')}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-btn font-label text-xs sm:text-sm font-bold border-2 transition-all ${
                activeTab === 'matches'
                  ? 'bg-primary text-white border-on-surface shadow-[2px_2px_0px_#1b1b1b]'
                  : 'bg-white text-on-surface border-transparent hover:border-on-surface'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300" />
              <span>Matches</span>
              {matches.length > 0 && (
                <span className="bg-amber-400 text-on-surface text-[10px] font-extrabold px-1.5 py-0.2 rounded-full border border-on-surface ml-0.5">
                  {matches.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('trades')}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-btn font-label text-xs sm:text-sm font-bold border-2 transition-all ${
                activeTab === 'trades'
                  ? 'bg-on-surface text-white border-on-surface shadow-[2px_2px_0px_#b60100]'
                  : 'bg-white text-on-surface border-transparent hover:border-on-surface'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Trades</span>
              {activeTradesCount > 0 && (
                <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full ml-0.5">
                  {activeTradesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-btn font-label text-xs sm:text-sm font-bold border-2 transition-all ${
                activeTab === 'profile'
                  ? 'bg-on-surface text-white border-on-surface shadow-[2px_2px_0px_#b60100]'
                  : 'bg-white text-on-surface border-transparent hover:border-on-surface'
              }`}
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </button>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 text-secondary hover:text-primary transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
