import React, { useEffect, useState } from 'react';
import barterlyIcon from '../assets/barterly-icon.png';
import { ArrowRight, Repeat, Sparkles, Shield, MapPin } from 'lucide-react';

const FEATURES = [
  {
    icon: Repeat,
    color: 'bg-red-50 text-primary border-red-200',
    title: 'Reciprocal Skill Trades',
    desc: 'Match with people who want what you know — and know what you want.'
  },
  {
    icon: Sparkles,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'AI-Powered Matching',
    desc: 'Smart two-sided matching finds your perfect skill swap partner nearby.'
  },
  {
    icon: Shield,
    color: 'bg-green-50 text-green-700 border-green-200',
    title: 'Trust & Reputation',
    desc: 'Verified profiles, peer reviews, and reputation scores keep trades safe.'
  },
  {
    icon: MapPin,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Neighbourhood First',
    desc: 'Trade with people in your area. Real connections, real community.'
  }
];

export default function LandingPage({ onGetStarted }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`min-h-screen flex flex-col bg-white transition-opacity duration-500
        ${visible ? 'opacity-100' : 'opacity-0'}
      `}
    >
      {/* Hero Section */}
      <section
        className="relative flex flex-col items-center justify-center text-center pt-14 pb-12 px-6 overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #b60100 0%, #7a0000 55%, #1b1b1b 100%)' }}
      >
        {/* Radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.1) 0%, transparent 65%)' }}
        />

        {/* App Icon */}
        <div className="relative mb-5">
          <img
            src={barterlyIcon}
            alt="Barterly"
            className="w-20 h-20 rounded-[20px] shadow-[0_6px_30px_rgba(0,0,0,0.5)] mx-auto"
          />
          <span
            className="absolute -inset-1 rounded-[24px] border border-white/20 animate-ping"
            style={{ animationDuration: '2s' }}
          />
        </div>

        <h1 className="font-headline font-extrabold text-4xl text-white tracking-tight leading-tight mb-2">
          BARTER<span className="text-white/60">LY</span>
        </h1>
        <p className="text-white/70 text-sm font-label tracking-[0.18em] uppercase mb-6">
          Direct Skill Trading
        </p>

        <p className="text-white/90 text-base font-body max-w-xs leading-relaxed mb-8">
          Trade your skills with your neighbours. No money. Just talent for talent.
        </p>

        <button
          onClick={onGetStarted}
          className="group flex items-center gap-2 bg-white text-primary font-label font-bold text-sm px-6 py-3 rounded-full border-2 border-white shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_4px_30px_rgba(182,1,0,0.5)] transition-all duration-300 hover:scale-105 active:scale-95"
        >
          Get Started Free
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
        </button>

        <p className="text-white/40 text-[11px] mt-4 font-body">No credit card • No fees • Just skills</p>

        {/* Wave bottom */}
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 60" preserveAspectRatio="none">
          <path d="M0,60 C360,0 1080,60 1440,20 L1440,60 Z" fill="white" />
        </svg>
      </section>

      {/* Features Grid */}
      <section className="px-5 pt-10 pb-8 max-w-lg mx-auto w-full">
        <h2 className="font-headline font-extrabold text-lg text-on-surface text-center mb-6">
          Why <span className="text-primary">Barterly</span>?
        </h2>
        <div className="grid grid-cols-1 gap-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="flex items-start gap-3 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border flex-shrink-0 ${f.color}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <p className="font-label font-bold text-sm text-on-surface">{f.title}</p>
                  <p className="text-xs text-secondary font-body mt-0.5">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="px-5 pb-12 max-w-lg mx-auto w-full text-center">
        <div className="bg-on-surface rounded-2xl p-6 text-white">
          <p className="font-headline font-extrabold text-lg mb-1">Ready to trade your first skill?</p>
          <p className="text-white/60 text-xs font-body mb-4">Join hundreds of skill traders in your neighbourhood.</p>
          <button
            onClick={onGetStarted}
            className="w-full bg-primary hover:bg-red-700 text-white font-label font-bold text-sm py-3 rounded-full transition-colors duration-200 flex items-center justify-center gap-2"
          >
            <Repeat className="w-4 h-4" />
            Start Trading Skills
          </button>
          <button
            onClick={onGetStarted}
            className="mt-3 text-white/50 text-xs font-body underline underline-offset-2 hover:text-white/80 transition-colors"
          >
            Already have an account? Log in
          </button>
        </div>
      </section>
    </div>
  );
}
