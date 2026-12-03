import React from 'react';
import { useStore } from '../store/useStore';
import { Repeat, LogOut, Sun, Moon } from 'lucide-react';
import { triggerHaptic, triggerHapticSelection } from '../services/nativeUX';

export default function Navbar() {
  const { setActiveTab, userProfile, logout, theme, toggleTheme } = useStore();

  const handleLogoClick = () => {
    triggerHapticSelection();
    setActiveTab('browse');
  };

  const handleToggleTheme = () => {
    triggerHaptic('medium');
    toggleTheme();
  };

  const handleLogout = () => {
    triggerHaptic('heavy');
    logout();
  };

  return (
    <header className="sticky top-0 z-40 bg-surface shadow-sm">
      {/* 1.5 cm Blank Off-White Top Layer Before Header */}
      <div className="top-blank-offwhite-layer pointer-events-none select-none" aria-hidden="true" />

      {/* Main Navbar Bar */}
      <div className="border-b-2 border-on-surface bg-surface">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={handleLogoClick}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-9 h-9 bg-primary text-white flex items-center justify-center rounded-btn border-2 border-on-surface glow-breathe group-hover:translate-y-[-1px] transition-transform">
            <Repeat className="w-5 h-5 font-bold" />
          </div>
          <div>
            <span className="font-headline font-extrabold text-xl tracking-tight text-on-surface">
              BARTER<span className="text-primary">LY</span>
            </span>
            <span className="block text-[9px] font-label text-secondary uppercase tracking-widest leading-none">
              Direct Skill Trading
            </span>
          </div>
        </div>

        {/* Right side controls: Theme toggle + User profile & logout */}
        <div className="flex items-center gap-2.5">
          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={handleToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            className="p-2 rounded-btn border-2 border-on-surface bg-white dark:bg-[#424242] text-on-surface hover:bg-gray-100 dark:hover:bg-[#616161] transition-all shadow-[2px_2px_0px_#1b1b1b] dark:shadow-[2px_2px_0px_#9e9e9e] flex items-center justify-center"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {userProfile && (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-label font-bold text-on-surface leading-tight">
                  {userProfile.name}
                </span>
                <span className="text-[9px] font-label text-primary font-bold tracking-wider leading-none">
                  {userProfile.badge || 'Completed Profile'}
                </span>
              </div>

              <button
                onClick={handleLogout}
                title="Sign Out"
                className="btn-secondary px-3 py-1.5 rounded-btn font-label font-bold text-xs uppercase tracking-wide flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5 text-primary" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}
