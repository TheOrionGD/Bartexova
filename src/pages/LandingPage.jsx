import React, { useEffect, useState, useRef } from 'react';
import bartexovaIcon from '../assets/bartexova-icon.png';
import { api } from '../services/api';
import { 
  ArrowRight, Repeat, Sparkles, Shield, MapPin, Star, Award, Lock, Eye, 
  Trash2, FileText, X, Mail, ExternalLink, CheckCircle, Target, Users, Zap
} from 'lucide-react';

function useIntersectionObserver(options = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15, ...options });

    const currentRef = ref.current;
    if (currentRef) {
      observer.observe(currentRef);
    }
    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [options]);

  return [ref, isVisible];
}

const ScrollReveal = ({ children, className = '', staggerDelay = '' }) => {
  const [ref, isVisible] = useIntersectionObserver();
  return (
    <div 
      ref={ref} 
      className={`${className} ${isVisible ? 'animate-fade-in-up' : 'opacity-0'} ${staggerDelay}`}
    >
      {children}
    </div>
  );
};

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
    title: 'Earn Endorsements',
    desc: 'Collect verified reviews, skill badges, and build a trusted public reputation score.',
    badge: 'Build Reputation'
  }
];

const FEATURES = [
  {
    icon: Target,
    title: 'Hyper-Local Matching',
    desc: 'Find experts in your exact neighborhood. Filter by distance and availability.'
  },
  {
    icon: Users,
    title: 'Community Driven',
    desc: 'Every trade builds trust. Our verified review system ensures high-quality exchanges.'
  },
  {
    icon: Zap,
    title: 'Instant Chat & Proposals',
    desc: 'Propose a trade instantly and chat in real-time to organize your learning session.'
  }
];

const TESTIMONIALS = [
  {
    name: 'Sarah J.',
    role: 'Learned React JS',
    quote: "I traded my Spanish lessons for React tutoring. Saved hundreds of dollars and made a great friend!",
    rating: 5
  },
  {
    name: 'Michael T.',
    role: 'Learned Guitar',
    quote: "Bartexova's community is incredible. The UI is gorgeous and the matching system actually works.",
    rating: 5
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

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    
    // Fetch real live browse data from API only if logged in
    const token = localStorage.getItem('bartexova_token');
    if (token) {
      api.getBrowse()
        .then(res => {
          if (res && res.users) {
            setLiveUsers(res.users.slice(0, 6));
          }
        })
        .catch((err) => {
          if (err.message?.toLowerCase().includes('unauthorized')) {
            localStorage.removeItem('bartexova_token');
          }
        });
    }

    return () => clearTimeout(t);
  }, []);

  return (
    <div className={`relative z-10 min-h-screen flex flex-col bg-transparent text-[#212121] dark:text-[#fafafa] transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {/* 1.5 cm Blank Off-White Top Layer Before Header */}
      <div className="top-blank-offwhite-layer pointer-events-none select-none sticky top-0 z-50" aria-hidden="true" />

      {/* HERO SECTION */}
      <section
        className="relative flex flex-col items-center justify-center text-center pt-20 pb-24 px-6 overflow-hidden"
        style={{ background: 'linear-gradient(160deg, rgba(33,33,33,0.7) 0%, rgba(66,66,66,0.6) 50%, rgba(182,1,0,0.85) 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.08) 0%, transparent 70%)' }} />

        <ScrollReveal className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 text-white/90 text-xs font-label font-semibold mb-8 shadow-xl animate-pulse">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>⚡ Built For You Only on Android (com.bartexova.app)</span>
        </ScrollReveal>

        <ScrollReveal className="relative mb-6 animate-float stagger-1">
          <div className="absolute inset-0 bg-white/20 blur-xl rounded-full animate-pulse-glow" />
          <img
            src={bartexovaIcon}
            alt="Bartexova App Icon"
            className="w-24 h-24 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] mx-auto border-2 border-white/30 relative z-10"
          />
        </ScrollReveal>

        <ScrollReveal staggerDelay="stagger-2">
          <h1 className="font-headline font-extrabold text-4xl sm:text-6xl text-white tracking-tight leading-tight max-w-2xl mb-4 drop-shadow-md">
            Trade Skills. <br className="hidden sm:inline" />
            <span className="text-amber-300">Build Real Trust.</span> <br className="sm:hidden"/> Grow Together.
          </h1>
        </ScrollReveal>

        <ScrollReveal staggerDelay="stagger-3">
          <p className="text-white/90 text-base sm:text-lg font-body max-w-xl leading-relaxed mb-10 drop-shadow">
            Swap expertise with verified peers in your neighborhood. Earn public skill endorsements and build a tangible reputation without spending a dollar.
          </p>
        </ScrollReveal>

        <ScrollReveal staggerDelay="stagger-4" className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-sm sm:max-w-lg z-10">
          <button
            onClick={onGetStarted}
            className="w-full group flex items-center justify-center gap-3 bg-[#b60100] hover:bg-[#930100] text-white font-label font-bold text-base px-8 py-4 rounded-xl shadow-[0_8px_20px_rgba(182,1,0,0.4)] border-2 border-[#212121] transition-all duration-300 hover:-translate-y-1"
          >
            <span>Start Trading Skills Free</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
          </button>
          
          <a
            href="/release_landing.html"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-label font-semibold text-sm px-6 py-4 rounded-xl border border-white/20 backdrop-blur-md transition-all hover:-translate-y-1"
          >
            <ExternalLink className="w-4 h-4 text-amber-300" />
            <span>High-Fidelity Page</span>
          </a>
        </ScrollReveal>

        <ScrollReveal staggerDelay="stagger-4" className="mt-8 z-10">
          <p className="text-white/60 text-xs font-body tracking-wider uppercase">Package: com.bartexova.app • 100% Free • Verified Community</p>
        </ScrollReveal>

        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 60" preserveAspectRatio="none">
          <path d="M0,60 C360,0 1080,60 1440,15 L1440,60 Z" fill="#fafafa" className="dark:fill-[#212121]" />
        </svg>
      </section>

      {/* WHY BARTEXOVA (FEATURES) */}
      <section className="px-6 py-20 max-w-5xl mx-auto w-full">
        <ScrollReveal className="text-center mb-14">
          <span className="text-xs font-label uppercase font-bold tracking-widest text-[#b60100] bg-red-100 dark:bg-red-900/30 dark:text-red-300 px-4 py-1.5 rounded-full border border-red-200 dark:border-red-800">
            Why Bartexova?
          </span>
          <h2 className="font-headline font-extrabold text-3xl text-slate-900 dark:text-white mt-4">
            A New Way To Learn & Grow
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <ScrollReveal key={i} staggerDelay={`stagger-${i+1}`} className="bg-white dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 group">
                <div className="w-14 h-14 bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="font-headline font-bold text-xl text-slate-900 dark:text-white mb-3">{feat.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 font-body leading-relaxed">{feat.desc}</p>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* 3-STEP HOW IT WORKS */}
      <section className="px-6 py-20 bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800/50">
        <div className="max-w-5xl mx-auto w-full">
          <ScrollReveal className="text-center mb-16">
            <span className="text-xs font-label uppercase font-bold tracking-widest text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              Simple 3-Step Exchange
            </span>
            <h2 className="font-headline font-extrabold text-3xl text-slate-900 dark:text-white mt-4">
              How Skill Bartering Works
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Desktop connecting line */}
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-slate-200 dark:bg-slate-700 -translate-y-1/2 z-0" />
            
            {HOW_IT_WORKS.map((hw, i) => (
              <ScrollReveal key={i} staggerDelay={`stagger-${i+1}`} className="bg-white dark:bg-slate-800 p-8 rounded-3xl border-2 border-slate-900 dark:border-slate-600 shadow-[6px_6px_0px_#0f172a] dark:shadow-[6px_6px_0px_#000000] relative z-10 flex flex-col items-center text-center hover:-translate-y-1 transition-transform">
                <span className="font-mono text-3xl font-extrabold text-white bg-[#b60100] w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-red-900/20">
                  {hw.step}
                </span>
                <span className="text-[10px] font-label font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 mb-4">
                  {hw.badge}
                </span>
                <h3 className="font-headline font-bold text-lg text-slate-900 dark:text-white mb-2">{hw.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 font-body leading-relaxed">{hw.desc}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* WALL OF LOVE (TESTIMONIALS) */}
      <section className="px-6 py-20 max-w-4xl mx-auto w-full">
        <ScrollReveal className="text-center mb-12">
          <span className="text-xs font-label uppercase font-bold tracking-widest text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 px-4 py-1.5 rounded-full border border-blue-200 dark:border-blue-800">
            Wall Of Love
          </span>
          <h2 className="font-headline font-extrabold text-3xl text-slate-900 dark:text-white mt-4">
            Loved by learners everywhere
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <ScrollReveal key={i} staggerDelay={`stagger-${i+1}`} className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xl relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-300/20 blur-2xl rounded-full" />
              <div className="flex gap-1 mb-4">
                {[...Array(t.rating)].map((_, j) => (
                  <Star key={j} className="w-5 h-5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-slate-700 dark:text-slate-200 font-body text-base italic leading-relaxed mb-6 relative z-10">
                "{t.quote}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-bold font-headline">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{t.name}</h4>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t.role}</span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* REAL ACTIVE COMMUNITY MEMBERS / BROWSE PREVIEW */}
      <section className="bg-white dark:bg-[#050a15] py-20 px-6 border-y border-slate-200 dark:border-slate-800/50">
        <div className="max-w-5xl mx-auto">
          <ScrollReveal className="text-center mb-14">
            <span className="text-xs font-label uppercase font-bold tracking-widest text-emerald-700 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300 px-4 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              Live Database Integration
            </span>
            <h2 className="font-headline font-extrabold text-3xl text-slate-900 dark:text-white mt-4">
              Real Community Skill Listings
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 font-body mt-3 max-w-lg mx-auto">
              Active members offering and requesting skills on Bartexova right now in your neighborhood.
            </p>
          </ScrollReveal>

          {liveUsers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {liveUsers.map((u, i) => (
                <ScrollReveal key={i} staggerDelay={`stagger-${(i%3)+1}`} className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-4 hover:shadow-lg transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold text-sm flex items-center justify-center shadow-md">
                          {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <span className="font-bold text-sm text-slate-900 dark:text-white block">{u.name}</span>
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{u.neighborhood || 'Local Trader'}</span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50 px-2.5 py-1 rounded-full text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {u.averageRating ? u.averageRating.toFixed(1) : '5.0'}
                      </span>
                    </div>

                    <div className="space-y-2.5 pt-2">
                      <div className="text-xs font-body text-slate-800 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                        <strong className="text-emerald-700 dark:text-emerald-400 font-label block mb-1">Offering:</strong> 
                        {u.skillsOffered?.map(s => s.title).join(', ') || 'Skill Expertise'}
                      </div>
                      <div className="text-xs font-body text-slate-800 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                        <strong className="text-blue-700 dark:text-blue-400 font-label block mb-1">Looking For:</strong> 
                        {u.skillsWanted?.map(s => s.title).join(', ') || 'Skill Exchange'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    <span>{u.completedTradeCount || 0} Trades Done</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Verified
                    </span>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          ) : (
            <ScrollReveal className="bg-slate-50 dark:bg-slate-800/50 p-10 rounded-3xl border border-slate-200 dark:border-slate-700 text-center space-y-3 max-w-2xl mx-auto shadow-sm">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-2 animate-pulse" />
              <p className="font-headline font-bold text-lg text-slate-900 dark:text-white">Live Skill Match Engine Ready</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 font-body max-w-md mx-auto">
                No active users found nearby at this very moment. Be the first to create your profile and start the local skill trading revolution!
              </p>
            </ScrollReveal>
          )}
        </div>
      </section>

      {/* INTERACTIVE PRIVACY & DATA SAFETY HUB */}
      <section className="px-6 py-20 max-w-5xl mx-auto w-full">
        <ScrollReveal className="bg-slate-900 text-white rounded-[2rem] p-8 sm:p-12 border-2 border-slate-900 dark:border-slate-700 shadow-[8px_8px_0px_#0f172a] dark:shadow-[8px_8px_0px_rgba(0,0,0,0.8)] space-y-10 relative overflow-hidden">
          {/* Decorative background circle */}
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-b border-slate-800 pb-8 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-300 text-xs font-label font-bold px-4 py-1.5 rounded-full border border-blue-400/30 mb-4">
                <Shield className="w-4 h-4" />
                Data Protection & Transparency
              </div>
              <h2 className="font-headline font-extrabold text-3xl text-white">Your Privacy is 100% Protected</h2>
              <p className="text-sm text-slate-300 font-body mt-2 max-w-lg leading-relaxed">
                We believe trust is built on transparency. Official governance details for <strong className="text-white font-mono bg-white/10 px-1.5 py-0.5 rounded">com.bartexova.app</strong>.
              </p>
            </div>

            <button
              onClick={() => setShowPrivacyModal(true)}
              className="bg-white hover:bg-slate-100 text-slate-900 px-6 py-3.5 rounded-xl font-label text-sm font-bold flex items-center gap-2 shrink-0 transition-all shadow-lg hover:-translate-y-1"
            >
              <FileText className="w-5 h-5 text-emerald-600" />
              <span>Full Privacy Policy</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            {PRIVACY_CARDS.map((pc, i) => {
              const Icon = pc.icon;
              return (
                <div key={i} className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700 hover:border-slate-500 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 space-y-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${pc.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="font-headline font-bold text-base text-white">{pc.title}</h4>
                  <p className="text-sm text-slate-300 font-body leading-relaxed">{pc.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-sm relative z-10">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-slate-300 font-body">Official Contact Email: <strong className="text-white font-mono selection:bg-amber-400 selection:text-slate-900">hello.theoriongd@gmail.com</strong></span>
            </div>
            <span className="text-xs font-mono bg-slate-900 text-slate-400 px-3 py-1.5 rounded-lg border border-slate-700 font-medium">App ID: com.bartexova.app</span>
          </div>
        </ScrollReveal>
      </section>

      {/* FINAL BOTTOM CTA */}
      <section className="px-6 pb-24 max-w-2xl mx-auto w-full text-center">
        <ScrollReveal className="bg-gradient-to-br from-slate-900 to-slate-800 dark:from-[#b60100] dark:to-[#7a0000] rounded-[2rem] p-10 sm:p-14 text-white border-2 border-slate-900 dark:border-red-950 shadow-[8px_8px_0px_#0f172a] dark:shadow-[8px_8px_0px_#000000] space-y-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />
          
          <h3 className="font-headline font-extrabold text-3xl sm:text-4xl relative z-10">Ready to trade skills?</h3>
          <p className="text-slate-300 dark:text-red-100 text-base font-body max-w-sm mx-auto relative z-10">
            Join thousands of verified learners exchanging knowledge daily on Bartexova.
          </p>
          
          <button
            onClick={onGetStarted}
            className="w-full sm:w-auto mx-auto bg-emerald-500 hover:bg-emerald-400 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-[#b60100] font-label font-bold text-base px-10 py-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-3 shadow-xl hover:shadow-2xl hover:-translate-y-1 relative z-10"
          >
            <Repeat className="w-5 h-5" />
            <span>Create Free Account</span>
          </button>
        </ScrollReveal>
      </section>

      {/* INTERACTIVE PRIVACY POLICY SLIDE-OVER MODAL */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl border-2 border-slate-900 dark:border-slate-700 shadow-2xl p-6 md:p-8 max-h-[90vh] overflow-y-auto relative space-y-6">
            
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2 rounded-xl">
                  <Shield className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-headline font-bold text-lg text-slate-900 dark:text-white">Bartexova Privacy Policy</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">Last Updated: July 31, 2026 • com.bartexova.app</p>
                </div>
              </div>
              
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6 text-sm text-slate-700 dark:text-slate-300 font-body leading-relaxed pr-2">
              <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 text-emerald-950 dark:text-emerald-200 font-medium">
                Welcome to <strong>Bartexova</strong>. Your privacy is critically important to us. This Privacy Policy explains how we collect, use, store, and protect your personal information when you use our services.
              </div>

              <div className="space-y-3">
                <h4 className="font-headline font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span> 
                  Information We Collect
                </h4>
                <div className="pl-8 space-y-2">
                  <p><strong>A. Information You Provide Directly:</strong> Account profile details (Name, Email, Neighborhood / Location, Bio, Skills Offered & Wanted) and trade proposal/session logs.</p>
                  <p><strong>B. Device & Technical Information:</strong> Push notification tokens (FCM) and Firebase Authentication UIDs.</p>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
                <h4 className="font-headline font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span> 
                  How We Use Your Information
                </h4>
                <p className="pl-8">We use your information strictly to facilitate skill bartering, calculate public reputation scores, send trade notifications, and process session disputes. We <strong className="text-slate-900 dark:text-white">do not sell, rent, or trade</strong> your data.</p>
              </div>

              <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
                <h4 className="font-headline font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span> 
                  Data Storage & Security
                </h4>
                <p className="pl-8">All data exchanged is encrypted using <strong>HTTPS/TLS encryption</strong> in transit and stored in protected MongoDB Atlas database clusters with Firebase Auth protocol security.</p>
              </div>

              <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
                <h4 className="font-headline font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span> 
                  Account & Data Deletion Rights
                </h4>
                <p className="pl-8">You may request complete deletion of your profile, FCM tokens, and associated data at any time by contacting our Data Protection Team.</p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 mt-6">
                <h4 className="font-headline font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider mb-3">Contact Us</h4>
                <div className="space-y-2 text-sm">
                  <p className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    Email: <strong className="font-mono text-slate-900 dark:text-white">hello.theoriongd@gmail.com</strong>
                  </p>
                  <p className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-slate-400" />
                    Application Package: <strong className="font-mono text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">com.bartexova.app</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-white font-label font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-md hover:-translate-y-0.5"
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
