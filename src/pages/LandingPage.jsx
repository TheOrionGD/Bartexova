import React, { useEffect, useState } from 'react';
import barterlyIcon from '../assets/barterly-icon.png';
import { api } from '../services/api';
import { ArrowRight, Repeat, Sparkles, Shield, MapPin, Star, Award, Lock, Eye, Trash2, FileText, X, Mail, ExternalLink, CheckCircle } from 'lucide-react';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'List Your Skills',
    desc: 'Offer your expertise (coding, design, music, languages) and request what you want to learn.',
    badge: '1-Min Setup'
  },
  {
    step: '02',
    title: 'Swap Knowledge 1-on-1',
    desc: 'Match with local peers and schedule interactive skill trading sessions online or in-person.',
    badge: 'Zero Money'
  },
  {
    step: '03',
    title: 'Earn Public Skill Endorsements',
    desc: 'Collect verified reviews, skill badges, and build a trusted public reputation score.',
    badge: 'Build Reputation'
  }
];

const PRIVACY_CARDS = [
  {
    icon: Lock,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    title: 'Encryption in Transit',
    desc: 'All communications and profile updates use industry-standard HTTPS/TLS encryption.'
  },
  {
    icon: Eye,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Zero Data Selling',
    desc: 'We never sell, rent, or trade your personal information to third parties or ad networks.'
  },
  {
    icon: Trash2,
    color: 'bg-purple-50 text-purple-700 border-purple-200',
    title: 'Full Deletion Rights',
    desc: 'You hold 100% ownership of your data and can request complete profile removal anytime.'
  }
];

export default function LandingPage({ onGetStarted }) {
  const [visible, setVisible] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [liveUsers, setLiveUsers] = useState([]);
  const [loadingLive, setLoadingLive] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    
    // Fetch real live browse data from API
    setLoadingLive(true);
    api.getBrowse()
      .then(res => {
        if (res && res.users) {
          setLiveUsers(res.users.slice(0, 6));
        }
      })
      .catch(err => console.warn('Browse API live fetch notice:', err.message))
      .finally(() => setLoadingLive(false));

    return () => clearTimeout(t);
  }, []);

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {/* 1.5 cm Blank Off-White Top Layer Before Header */}
      <div className="top-blank-offwhite-layer pointer-events-none select-none sticky top-0 z-50" aria-hidden="true" />

      {/* HERO SECTION */}
      <section
        className="relative flex flex-col items-center justify-center text-center pt-16 pb-16 px-6 overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0f172a 0%, #1e1b4b 45%, #b60100 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />

        {/* Live Reputation Ticker */}
        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 text-white/90 text-xs font-label font-semibold mb-6 animate-pulse">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>⚡ Built For You Only on Android (com.barterly.app)</span>
        </div>

        {/* App Icon */}
        <div className="relative mb-5">
          <img
            src={barterlyIcon}
            alt="Barterly App Icon"
            className="w-20 h-20 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] mx-auto border-2 border-white/30"
          />
        </div>

        <h1 className="font-headline font-extrabold text-3xl sm:text-5xl text-white tracking-tight leading-tight max-w-xl mb-3">
          Trade Skills. <br className="hidden sm:inline" />
          <span className="text-amber-300">Build Real Trust.</span> Grow Together.
        </h1>

        <p className="text-white/80 text-sm sm:text-base font-body max-w-md leading-relaxed mb-8">
          Swap expertise with verified peers in your neighborhood. Earn public skill endorsements and build a tangible reputation without spending a dollar.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs sm:max-w-md">
          <button
            onClick={onGetStarted}
            className="w-full group flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-label font-bold text-sm px-6 py-3.5 rounded-xl shadow-lg hover:shadow-emerald-500/30 transition-all duration-200"
          >
            <span>Start Trading Skills Free</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          
          <a
            href="/release_landing.html"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-label font-semibold text-sm px-5 py-3.5 rounded-xl border border-white/20 backdrop-blur-sm transition-all"
          >
            <ExternalLink className="w-4 h-4 text-emerald-300" />
            <span>High-Fidelity Release Page</span>
          </a>
        </div>

        <p className="text-white/50 text-[11px] mt-4 font-body">Package: com.barterly.app • 100% Free • Verified Community</p>

        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 40" preserveAspectRatio="none">
          <path d="M0,40 C360,0 1080,40 1440,10 L1440,40 Z" fill="#f8fafc" />
        </svg>
      </section>

      {/* 3-STEP HOW IT WORKS */}
      <section className="px-6 py-12 max-w-4xl mx-auto w-full">
        <div className="text-center mb-10">
          <span className="text-xs font-label uppercase font-bold tracking-widest text-emerald-600 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
            Simple 3-Step Exchange
          </span>
          <h2 className="font-headline font-extrabold text-2xl text-slate-900 mt-2">
            How Skill Bartering Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((hw, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] relative flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-2xl font-extrabold text-slate-900 bg-slate-100 w-10 h-10 rounded-xl flex items-center justify-center border border-slate-300">
                    {hw.step}
                  </span>
                  <span className="text-[10px] font-label font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {hw.badge}
                  </span>
                </div>
                <h3 className="font-headline font-bold text-base text-slate-900 mb-1.5">{hw.title}</h3>
                <p className="text-xs text-slate-600 font-body leading-relaxed">{hw.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* REAL ACTIVE COMMUNITY MEMBERS / BROWSE PREVIEW */}
      <section className="bg-white py-12 px-6 border-y border-slate-200">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-label uppercase font-bold tracking-widest text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
              Live Database Integration
            </span>
            <h2 className="font-headline font-extrabold text-2xl text-slate-900 mt-2">
              Real Community Skill Listings
            </h2>
            <p className="text-xs text-slate-600 font-body mt-1">
              Active members offering and requesting skills on Barterly right now.
            </p>
          </div>

          {liveUsers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {liveUsers.map((u, i) => (
                <div key={i} className="bg-slate-50 p-5 rounded-2xl border border-slate-300 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                          {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900 block">{u.name}</span>
                          <span className="text-[10px] font-mono text-slate-500">{u.neighborhood || 'Local Trader'}</span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {u.averageRating ? u.averageRating.toFixed(1) : '5.0'}
                      </span>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <div className="text-[11px] font-body text-slate-800">
                        <strong className="text-emerald-700 font-label">Offers:</strong> {u.skillsOffered?.map(s => s.title).join(', ') || 'Skill Expertise'}
                      </div>
                      <div className="text-[11px] font-body text-slate-800">
                        <strong className="text-blue-700 font-label">Wants:</strong> {u.skillsWanted?.map(s => s.title).join(', ') || 'Skill Exchange'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>Completed Trades: {u.completedTradeCount || 0}</span>
                    <span className="text-emerald-700 font-bold">Verified Member</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-300 text-center space-y-2">
              <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-headline font-bold text-sm text-slate-900">Live Skill Match Engine Ready</p>
              <p className="text-xs text-slate-600 font-body max-w-sm mx-auto">
                Sign up to create your profile and match with local skill traders in your neighborhood.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* INTERACTIVE PRIVACY & DATA SAFETY HUB (REAL DATA FROM PRIVACY_POLICY.md) */}
      <section className="px-6 py-12 max-w-4xl mx-auto w-full">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 border-2 border-slate-900 shadow-[8px_8px_0px_#0f172a] space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-blue-500/20 text-blue-300 text-xs font-label font-bold px-3 py-1 rounded-full border border-blue-400/30 mb-2">
                <Shield className="w-3.5 h-3.5" />
                Data Protection & Privacy Policy Transparency
              </div>
              <h2 className="font-headline font-extrabold text-2xl text-white">Your Privacy is 100% Protected</h2>
              <p className="text-xs text-slate-300 font-body mt-1 max-w-lg">
                We believe trust is built on transparency. Official governance details for <strong className="text-white font-mono">com.barterly.app</strong>.
              </p>
            </div>

            <button
              onClick={() => setShowPrivacyModal(true)}
              className="bg-white text-slate-900 hover:bg-slate-100 px-4 py-2.5 rounded-xl font-label text-xs font-bold flex items-center gap-2 shrink-0 transition-colors shadow-md"
            >
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Full Privacy Policy</span>
            </button>
          </div>

          {/* Interactive Privacy Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRIVACY_CARDS.map((pc, i) => {
              const Icon = pc.icon;
              return (
                <div key={i} className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700 hover:border-slate-500 transition-all space-y-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${pc.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="font-headline font-bold text-sm text-white">{pc.title}</h4>
                  <p className="text-xs text-slate-300 font-body leading-relaxed">{pc.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-amber-400" />
              <span className="text-slate-300 font-body">Official Contact Email: <strong className="text-white font-mono">hello.theoriongd@gmail.com</strong></span>
            </div>
            <span className="text-[10px] font-mono bg-slate-900 text-slate-400 px-2.5 py-1 rounded border border-slate-700">Package: com.barterly.app</span>
          </div>
        </div>
      </section>

      {/* FINAL BOTTOM CTA */}
      <section className="px-6 pb-14 max-w-lg mx-auto w-full text-center">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] space-y-4">
          <h3 className="font-headline font-extrabold text-2xl">Ready to trade skills & build reputation?</h3>
          <p className="text-slate-300 text-xs font-body max-w-xs mx-auto">
            Join verified skill traders exchanging knowledge daily on Barterly.
          </p>
          
          <button
            onClick={onGetStarted}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-label font-bold text-sm py-3.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg"
          >
            <Repeat className="w-4 h-4" />
            <span>Get Started & Create Account</span>
          </button>
        </div>
      </section>

      {/* INTERACTIVE PRIVACY POLICY SLIDE-OVER MODAL */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-2xl rounded-2xl border-2 border-slate-900 shadow-[8px_8px_0px_#0f172a] p-6 max-h-[90vh] overflow-y-auto relative space-y-5">
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-headline font-bold text-base text-slate-900">Barterly Privacy Policy</h3>
                  <p className="text-[11px] text-slate-500 font-mono">Last Updated: July 31, 2026 • com.barterly.app</p>
                </div>
              </div>
              
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="text-slate-400 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700 font-body leading-relaxed max-h-[65vh] overflow-y-auto pr-2">
              <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200 text-emerald-950 font-medium">
                Welcome to <strong>Barterly</strong>. Your privacy is critically important to us. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our services.
              </div>

              <div className="space-y-2">
                <h4 className="font-headline font-bold text-sm text-slate-900 uppercase tracking-wide">1. Information We Collect</h4>
                <p><strong>A. Information You Provide Directly:</strong> Account profile details (Name, Email, Neighborhood / Location, Bio, Skills Offered & Wanted) and trade proposal/session logs.</p>
                <p><strong>B. Device & Technical Information:</strong> Push notification tokens (FCM) and Firebase Authentication UIDs.</p>
              </div>

              <div className="space-y-2 border-t pt-3">
                <h4 className="font-headline font-bold text-sm text-slate-900 uppercase tracking-wide">2. How We Use Your Information</h4>
                <p>We use your information strictly to facilitate skill bartering, calculate public reputation scores, send trade notifications, and process session disputes. We <strong>do not sell, rent, or trade</strong> your data.</p>
              </div>

              <div className="space-y-2 border-t pt-3">
                <h4 className="font-headline font-bold text-sm text-slate-900 uppercase tracking-wide">3. Data Storage & Security</h4>
                <p>All data exchanged is encrypted using <strong>HTTPS/TLS encryption</strong> in transit and stored in protected MongoDB Atlas database clusters with Firebase Auth protocol security.</p>
              </div>

              <div className="space-y-2 border-t pt-3">
                <h4 className="font-headline font-bold text-sm text-slate-900 uppercase tracking-wide">4. Account & Data Deletion Rights</h4>
                <p>You may request complete deletion of your profile, FCM tokens, and associated data at any time by contacting our Data Protection Team.</p>
              </div>

              <div className="bg-slate-100 p-3.5 rounded-xl border border-slate-300 space-y-1">
                <h4 className="font-headline font-bold text-xs text-slate-900 uppercase">5. Contact Us</h4>
                <p>Email: <strong className="font-mono text-slate-900">hello.theoriongd@gmail.com</strong></p>
                <p>Application Package: <strong className="font-mono text-slate-900">com.barterly.app</strong></p>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-label font-bold text-xs px-5 py-2.5 rounded-xl transition-all"
              >
                Close Privacy Policy
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
