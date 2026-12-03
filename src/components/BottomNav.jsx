import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { Compass, Sparkles, MessageSquare, User } from 'lucide-react';
import { triggerHapticSelection } from '../services/nativeUX';

export default function BottomNav() {
  const { activeTab, setActiveTab, matches, trades } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const collapseTimer = useRef(null);

  const handleTabClick = (tabId) => {
    triggerHapticSelection();
    setActiveTab(tabId);
  };

  const activeTradesCount = trades.filter(
    t => t.status === 'proposed' || t.status === 'accepted'
  ).length;

  const navItems = [
    { id: 'browse', label: 'Browse', icon: Compass, badge: null },
    {
      id: 'matches',
      label: 'Matches',
      icon: Sparkles,
      badge: matches.length > 0 ? matches.length : null,
      badgeColor: 'bg-amber-400 text-on-surface'
    },
    {
      id: 'trades',
      label: 'Trades',
      icon: MessageSquare,
      badge: activeTradesCount > 0 ? activeTradesCount : null,
      badgeColor: 'bg-primary text-white'
    },
    { id: 'profile', label: 'Profile', icon: User, badge: null }
  ];

  // Auto-expand safety net after 10s
  useEffect(() => {
    if (collapsed) {
      collapseTimer.current = setTimeout(() => setCollapsed(false), 10000);
    } else {
      clearTimeout(collapseTimer.current);
    }
    return () => clearTimeout(collapseTimer.current);
  }, [collapsed]);

  return (
    <>
      {/* Collapsed ghost handle — anchored at bottom */}
      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          onTouchEnd={(e) => { e.preventDefault(); setCollapsed(false); }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 nav-collapse-transition
            bg-white/30 backdrop-blur-sm border border-white/50 rounded-full
            w-16 h-2.5 flex items-center justify-center
            hover:bg-white/50 active:scale-95 cursor-pointer"
          aria-label="Show navigation"
          style={{ touchAction: 'manipulation' }}
        >
          {/* Pill indicator */}
          <span className="w-8 h-1 rounded-full bg-on-surface/30 block" />
        </button>
      )}

      {/* Full nav — slides down to hide, up to show */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-40 nav-collapse-transition
          max-w-md w-[92%] sm:w-full
          bg-white/95 backdrop-blur-md border-2 border-on-surface
          shadow-[4px_4px_0px_#1b1b1b] rounded-container
          ${collapsed
            ? 'bottom-[-120px] opacity-0 pointer-events-none'
            : 'bottom-4 opacity-100 pointer-events-auto'
          }
        `}
      >
        {/* Drag Handle Bar — clicking/touching this hides the nav */}
        <button
          onClick={() => setCollapsed(true)}
          onTouchEnd={(e) => { e.preventDefault(); setCollapsed(true); }}
          className="w-full flex justify-center pt-2 pb-0.5 cursor-pointer group"
          aria-label="Hide navigation"
          style={{ touchAction: 'manipulation' }}
        >
          <span className="w-10 h-1 rounded-full bg-on-surface/20 group-hover:bg-on-surface/40 group-active:bg-on-surface/60 transition-colors duration-150 block" />
        </button>

        {/* Nav Items */}
        <div className="flex justify-around items-center overflow-x-auto scrollbar-none flex-nowrap pb-2 px-3 pt-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`
                  relative flex flex-col items-center justify-center py-1 px-3.5 rounded-xl
                  transition-all duration-200 min-w-[72px]
                  ${isActive
                    ? 'text-primary font-bold scale-105'
                    : 'text-secondary hover:text-on-surface'
                  }
                `}
              >
                <div className={`p-1.5 rounded-lg transition-colors ${isActive ? 'nav-tab-active-glow' : 'bg-transparent'}`}>
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px] text-primary' : 'stroke-[2px]'}`} />
                </div>
                <span className={`text-[10px] font-label font-bold tracking-wider mt-0.5 transition-opacity duration-200 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                  {item.label}
                </span>

                {item.badge !== null && (
                  <span className={`absolute top-0.5 right-2.5 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-on-surface relative badge-ping ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
