import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useStore } from '../store/useStore';
import { Award, BookOpen, Handshake, X } from 'lucide-react';

export default function RewardAnimation() {
  const { rewardConfig, closeReward } = useStore();

  useEffect(() => {
    if (rewardConfig) {
      // Fire confetti when it mounts
      const duration = 2500;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.6 },
          colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899']
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.6 },
          colors: ['#10b981', '#f59e0b', '#3b82f6', '#ec4899']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    }
  }, [rewardConfig]);

  if (!rewardConfig) return null;

  const Icon = rewardConfig.type === 'trade' ? Handshake 
             : rewardConfig.type === 'learn' ? BookOpen 
             : Award;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full mx-4 shadow-[8px_8px_0px_#0f172a] relative flex flex-col items-center text-center border-2 border-slate-900 animate-slide-in">
        <button 
          onClick={closeReward}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 shadow-inner relative">
          <div className="absolute inset-0 bg-emerald-400 rounded-full animate-ping opacity-20"></div>
          <Icon className="w-10 h-10 text-emerald-600 relative z-10" />
        </div>
        
        <h2 className="font-headline font-bold text-2xl text-slate-900 mb-2">
          {rewardConfig.title}
        </h2>
        <p className="text-slate-600 font-body mb-8">
          {rewardConfig.subtitle}
        </p>
        
        <button 
          onClick={closeReward}
          className="w-full bg-emerald-600 text-white font-label font-bold py-3.5 rounded-xl hover:bg-emerald-700 transition-colors shadow-md hover:shadow-lg active:scale-95"
        >
          Awesome!
        </button>
      </div>
    </div>
  );
}
