import React from 'react';
import { useStore } from '../store/useStore';
import { Repeat, GraduationCap, BookOpenCheck, Sparkles } from 'lucide-react';
import { triggerHapticSelection } from '../services/nativeUX';

export default function PathwaySelector() {
  const { activePathway, setActivePathway } = useStore();

  const pathways = [
    {
      id: 'trade',
      title: 'Skill Trade',
      subtitle: 'Peer-to-peer barter',
      icon: Repeat,
      badge: 'Existing Way',
      colorClass: 'text-primary border-primary bg-primary/5 dark:bg-primary/10'
    },
    {
      id: 'platforms',
      title: 'Online Platforms',
      subtitle: 'Coursera, HP LIFE & more',
      icon: GraduationCap,
      badge: 'Curated Hub',
      colorClass: 'text-emerald-600 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30'
    },
    {
      id: 'aistory',
      title: 'AI Story Mode',
      subtitle: 'Storytelling interactive tutor',
      icon: BookOpenCheck,
      badge: 'Interactive AI',
      colorClass: 'text-purple-600 border-purple-600 bg-purple-50 dark:bg-purple-950/30'
    }
  ];

  const handleSelect = (id) => {
    triggerHapticSelection();
    setActivePathway(id);
  };

  return (
    <div className="bg-white dark:bg-[#2c2c2c] p-3 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] mb-6">
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-1.5 font-headline font-extrabold text-xs uppercase tracking-wider text-on-surface">
          <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>Choose Learning & Trading Pathway</span>
        </div>
        <span className="text-[10px] font-label text-secondary">3 Modes Available</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {pathways.map((p) => {
          const Icon = p.icon;
          const isActive = activePathway === p.id;
          return (
            <button
              key={p.id}
              onClick={() => handleSelect(p.id)}
              className={`
                relative p-3 rounded-btn border-2 text-left transition-all duration-200 flex flex-col justify-between
                ${isActive
                  ? `${p.colorClass} shadow-[3px_3px_0px_#1b1b1b] translate-y-[-1px] font-bold`
                  : 'border-gray-200 dark:border-gray-700 bg-surface hover:border-gray-400 text-secondary hover:text-on-surface'
                }
              `}
            >
              <div className="flex items-center justify-between mb-1">
                <div className={`p-1.5 rounded-md ${isActive ? 'bg-white dark:bg-black/30 shadow-sm' : 'bg-gray-100 dark:bg-gray-800'}`}>
                  <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5px]' : 'stroke-[2px]'}`} />
                </div>
                <span className={`text-[9px] font-label font-extrabold px-1.5 py-0.5 rounded border uppercase tracking-wider ${isActive ? 'bg-white/80 dark:bg-black/40 border-current' : 'bg-gray-100 text-gray-600 border-gray-300'}`}>
                  {p.badge}
                </span>
              </div>

              <div>
                <span className="block font-headline font-bold text-sm leading-tight text-on-surface">
                  {p.title}
                </span>
                <span className="block text-[10px] font-body text-secondary mt-0.5">
                  {p.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
