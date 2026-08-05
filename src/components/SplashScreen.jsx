import React, { useEffect, useState } from 'react';
import barterlyIcon from '../assets/barterly-icon.png';

export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState('enter'); // 'enter' | 'pulse' | 'exit'

  useEffect(() => {
    // enter → show splash fully
    const t1 = setTimeout(() => setPhase('pulse'), 400);
    // pulse → hold
    const t2 = setTimeout(() => setPhase('exit'), 2000);
    // exit → dismiss
    const t3 = setTimeout(() => onDone(), 2600);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#212121]
        transition-opacity duration-500
        ${phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'}
      `}
      style={{ background: 'linear-gradient(145deg, #212121 0%, #424242 50%, #b60100 100%)' }}
    >
      {/* Radial glow background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, transparent 70%)'
        }}
      />

      {/* Icon */}
      <div
        className={`relative transition-all duration-700
          ${phase === 'enter' ? 'opacity-0 scale-75' : 'opacity-100 scale-100'}
        `}
      >
        <img
          src={barterlyIcon}
          alt="Barterly"
          className="w-28 h-28 rounded-[28px] shadow-[0_8px_40px_rgba(0,0,0,0.45)]"
          style={{
            animation: phase === 'pulse' ? 'splashIconGlow 0.9s ease-in-out infinite alternate' : 'none'
          }}
        />
        {/* Ping ring */}
        {phase === 'pulse' && (
          <span className="absolute inset-0 rounded-[28px] border-2 border-white/30 animate-ping" />
        )}
      </div>

      {/* Wordmark */}
      <div
        className={`mt-6 text-center transition-all duration-700 delay-200
          ${phase === 'enter' ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}
        `}
      >
        <h1 className="font-headline font-extrabold text-3xl tracking-tight text-white">
          BARTER<span className="text-white/70">LY</span>
        </h1>
        <p className="text-white/60 text-xs font-label tracking-[0.2em] uppercase mt-1">
          Direct Skill Trading
        </p>
      </div>

      {/* Loading dots */}
      <div
        className={`mt-10 flex gap-1.5 transition-all duration-500 delay-500
          ${phase === 'enter' ? 'opacity-0' : 'opacity-100'}
        `}
      >
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-white/50"
            style={{ animation: `dotBounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>

      <style>{`
        @keyframes dotBounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1.1); opacity: 1; }
        }
        @keyframes splashIconGlow {
          from { box-shadow: 0 8px 40px rgba(0,0,0,0.45); }
          to   { box-shadow: 0 8px 60px rgba(182,1,0,0.6), 0 0 30px rgba(255,255,255,0.12); }
        }
      `}</style>
    </div>
  );
}
