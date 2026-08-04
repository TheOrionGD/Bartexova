import React from 'react';
import { useStore } from '../store/useStore';
import { Compass, Sparkles, MessageSquare, User } from 'lucide-react';

export default function BottomNav() {
  const { activeTab, setActiveTab, matches, trades } = useStore();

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

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-white/95 backdrop-blur-md border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] rounded-container max-w-md w-[92%] sm:w-full py-2 px-3">
      <div className="flex justify-around items-center overflow-x-auto scrollbar-none flex-nowrap">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 px-3.5 rounded-xl transition-all duration-200 min-w-[72px] ${
                isActive
                  ? 'text-primary font-bold scale-105'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              <div className={`p-1.5 rounded-lg transition-colors ${isActive ? 'bg-red-50' : 'bg-transparent'}`}>
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px] text-primary' : 'stroke-[2px]'}`} />
              </div>
              <span className="text-[10px] font-label font-bold tracking-wider mt-0.5">{item.label}</span>

              {item.badge !== null && (
                <span className={`absolute top-0.5 right-2.5 text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-on-surface ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
