import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { loginWithGoogle } from '../services/firebase';
import { api } from '../services/api';
import { getGPSLocation } from '../services/location';
import { 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Sparkles, 
  MapPin, 
  Compass, 
  CheckCircle2, 
  Mail, 
  Lock, 
  ArrowRight, 
  RefreshCw, 
  AlertCircle, 
  User, 
  Smartphone, 
  KeyRound, 
  HeartHandshake,
  Repeat,
  Globe,
  Wrench,
  Shield,
  Layers
} from 'lucide-react';

const CATEGORIES = ['Music', 'Languages', 'Fitness', 'Tech & Coding', 'Culinary', 'Design', 'Crafts & DIY', 'Gardening', 'Tutoring'];

export default function AuthPage({ onAuthSuccess }) {
  const { setAuthToken, syncUserProfile } = useStore();
  const [step, setStep] = useState('auth'); // 'auth' | 'onboarding'
  const [authTab, setAuthTab] = useState('email'); // 'email' | 'google'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auth credentials
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState('');

  // Resend OTP Countdown Timer
  const [resendTimer, setResendTimer] = useState(0);

  // Onboarding profile
  const [name, setName] = useState('');
  const [neighborhood, setNeighborhood] = useState('Downtown Brooklyn');
  const [bio, setBio] = useState('');
  
  // Real-time location and platform state
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [isAndroidDevice, setIsAndroidDevice] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [locStatus, setLocStatus] = useState('');

  // Profile integrity states
  const [trustAgreement, setTrustAgreement] = useState(true);
  const [addressMatchAgreement, setAddressMatchAgreement] = useState(true);
  const [skillAuthenticityAgreement, setSkillAuthenticityAgreement] = useState(true);
  const [barterPreference, setBarterPreference] = useState('either');
  const [neighborhoodStatus, setNeighborhoodStatus] = useState('resident');
  const [verificationType, setVerificationType] = useState('community_reference');
  
  const [skillsOffered, setSkillsOffered] = useState([
    { title: 'Guitar Lessons', category: 'Music' }
  ]);
  const [skillsWanted, setSkillsWanted] = useState([
    { title: 'Spanish Practice', category: 'Languages' }
  ]);

  const [offeredInput, setOfferedInput] = useState('');
  const [offeredCat, setOfferedCat] = useState('Music');
  const [wantedInput, setWantedInput] = useState('');
  const [wantedCat, setWantedCat] = useState('Languages');

  // Detect Android device on component mount
  useEffect(() => {
    const isAndroid = /Android/i.test(navigator.userAgent);
    setIsAndroidDevice(isAndroid);
  }, []);

  // Timer effect for OTP resend
  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleSendEmailOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.sendEmailOtp(email);
      setIsOtpSent(true);
      setResendTimer(30);
    } catch (err) {
      setError(err.message || 'Failed to send login code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    if (!otpCode || otpCode.length < 4) {
      setError('Please enter the verification code sent to your email.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.verifyEmailOtp(email, otpCode);
      setAuthToken(res.token, res.user.email);
      setFirebaseUid(res.user.uid);
      try {
        const profile = await api.getMe();
        useStore.setState({ userProfile: profile });
        if (onAuthSuccess) onAuthSuccess();
      } catch (err) {
        if (!name) setName(res.user.name || email.split('@')[0]);
        setStep('onboarding');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await loginWithGoogle();
      const userEmail = res.user?.email || res.user?.googleEmail;
      const userUid = res.user?.uid || res.user?.firebaseUid;
      setAuthToken(res.token, userEmail);
      if (userUid) setFirebaseUid(userUid);
      try {
        const profile = await api.getMe();
        useStore.setState({ userProfile: profile });
        if (onAuthSuccess) onAuthSuccess();
      } catch (err) {
        setName(res.user?.displayName || res.user?.name || userEmail.split('@')[0] || 'Google Member');
        setStep('onboarding');
      }
    } catch (err) {
      console.warn('[Google Auth Error]', err.message);
      setError(err.message || 'Google Sign-In failed. Please use Email Code login.');
    } finally {
      setLoading(false);
    }
  };

  // Smart Geolocation Fetcher
  const handleFetchLocation = async () => {
    setLocLoading(true);
    setLocStatus('Acquiring GPS location...');
    try {
      const loc = await getGPSLocation();
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      if (loc.neighborhood) {
        setNeighborhood(loc.neighborhood);
      }
      setLocStatus(`GPS Verified: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}${loc.neighborhood ? ` (${loc.neighborhood})` : ''}`);
    } catch (err) {
      setLocStatus(`GPS Alert: ${err.message}`);
    } finally {
      setLocLoading(false);
    }
  };

  const addOfferedSkill = () => {
    if (!offeredInput.trim()) return;
    setSkillsOffered([...skillsOffered, { title: offeredInput.trim(), category: offeredCat }]);
    setOfferedInput('');
  };

  const removeOfferedSkill = (index) => {
    setSkillsOffered(skillsOffered.filter((_, i) => i !== index));
  };

  const addWantedSkill = () => {
    if (!wantedInput.trim()) return;
    setSkillsWanted([...skillsWanted, { title: wantedInput.trim(), category: wantedCat }]);
    setWantedInput('');
  };

  const removeWantedSkill = (index) => {
    setSkillsWanted(skillsWanted.filter((_, i) => i !== index));
  };

  const handleFinishOnboarding = async (e) => {
    e.preventDefault();
    if (!name || !neighborhood || skillsOffered.length === 0 || skillsWanted.length === 0) {
      setError('Please complete all required profile fields (Full Name, Neighborhood, Offered & Wanted Skills)');
      return;
    }
    
    let calculatedBadge = 'Completed Profile';
    if (
      trustAgreement &&
      addressMatchAgreement &&
      skillAuthenticityAgreement &&
      latitude !== null &&
      verificationType !== 'self_declared'
    ) {
      calculatedBadge = '100% Verified Trade Member';
    }

    setLoading(true);
    setError(null);
    try {
      await syncUserProfile({
        firebaseUid,
        name,
        email: email || `${firebaseUid}@barterly.org`,
        neighborhood,
        bio,
        skillsOffered,
        skillsWanted,
        latitude,
        longitude,
        isAndroidDevice,
        trustAgreement,
        addressMatchAgreement,
        skillAuthenticityAgreement,
        barterPreference,
        neighborhoodStatus,
        verificationType,
        badge: calculatedBadge
      });
    } catch (err) {
      setError(err.message || 'Profile creation failed');
    } finally {
      setLoading(false);
      if (onAuthSuccess) onAuthSuccess();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#18262b] via-[#121c20] to-[#0c1316] text-slate-100 flex flex-col justify-start items-center pb-12 font-body selection:bg-amber-500 selection:text-slate-950">
      {/* Safe Area Top Layer */}
      <div className="top-blank-offwhite-layer pointer-events-none select-none sticky top-0 z-50 bg-[#18262b] border-b border-amber-500/10" aria-hidden="true" />
      
      <div className="w-full max-w-md sm:max-w-lg bg-[#162227]/90 backdrop-blur-xl rounded-3xl border border-amber-500/20 shadow-[0_20px_60px_rgba(0,0,0,0.7)] p-6 sm:p-8 my-6 mx-4 sm:mx-auto overflow-hidden relative">
        
        {/* Top Metallic Bevel Highlight */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-700 via-amber-500 to-rose-700" />

        {/* Brand Header */}
        <div className="text-center mb-6 pt-2">
          {/* Metallic Interlocking Logo Badge */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-700/30 via-rose-700/20 to-amber-900/40 border border-amber-500/40 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_8px_20px_rgba(0,0,0,0.5)] mx-auto mb-3 relative group">
            <Repeat className="w-8 h-8 text-amber-300 transform -rotate-45 transition-transform duration-500 group-hover:rotate-180" />
            <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow">
              Live
            </span>
          </div>

          <h1 className="font-headline font-black text-3xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-rose-200 uppercase">
            BARTER<span className="text-rose-400">LY</span>
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xs mx-auto leading-relaxed font-medium">
            Persistent, direct two-sided skill trading without money.
          </p>

          {/* Value Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-rose-950/40 text-rose-300 border border-rose-800/40 shadow-sm backdrop-blur-md">
              <HeartHandshake className="w-3.5 h-3.5 text-rose-400" /> 100% Cashless
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-amber-950/40 text-amber-300 border border-amber-800/40 shadow-sm backdrop-blur-md">
              <MapPin className="w-3.5 h-3.5 text-amber-400" /> Local Neighbors
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-teal-950/40 text-teal-300 border border-teal-800/40 shadow-sm backdrop-blur-md">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" /> Verified Trades
            </span>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-5 p-3.5 bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-medium rounded-2xl flex items-start gap-2 animate-fadeIn shadow-lg backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-rose-100">{error}</p>
            </div>
            <button 
              type="button" 
              onClick={() => setError(null)}
              className="text-rose-400 hover:text-rose-200 font-bold ml-1"
            >
              ×
            </button>
          </div>
        )}

        {step === 'auth' ? (
          <div className="space-y-6">
            {/* Auth Mode Pill Tabs */}
            <div className="grid grid-cols-2 p-1.5 bg-[#0e171b]/80 rounded-full border border-amber-500/20 text-xs font-bold shadow-inner">
              <button
                type="button"
                onClick={() => { setAuthTab('email'); setError(null); }}
                className={`py-2.5 rounded-full transition-all duration-300 flex items-center justify-center gap-2 ${
                  authTab === 'email' 
                    ? 'bg-gradient-to-r from-rose-800/90 to-amber-800/90 text-amber-100 shadow-[0_2px_10px_rgba(180,70,40,0.4)] font-extrabold border border-amber-500/30' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Mail className="w-4 h-4 text-amber-300" />
                Email Code
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('google'); setError(null); }}
                className={`py-2.5 rounded-full transition-all duration-300 flex items-center justify-center gap-2 ${
                  authTab === 'google' 
                    ? 'bg-gradient-to-r from-rose-800/90 to-amber-800/90 text-amber-100 shadow-[0_2px_10px_rgba(180,70,40,0.4)] font-extrabold border border-amber-500/30' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                Google Sign In
              </button>
            </div>

            {authTab === 'email' ? (
              <div className="space-y-4">
                {!isOtpSent ? (
                  <form onSubmit={handleSendEmailOtp} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold text-amber-200/80 uppercase tracking-widest mb-1.5">
                        Your Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-amber-400/60 absolute left-4 top-3.5" />
                        <input
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-11 pr-4 py-3 text-xs bg-[#0c1417] border border-amber-500/30 rounded-2xl focus:bg-[#101b1f] focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 text-slate-100 transition-all font-medium placeholder-slate-500 shadow-inner"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                        We'll send a 7-digit security login code to your inbox.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !email}
                      className="w-full py-3.5 px-6 bg-gradient-to-r from-rose-700 via-amber-700 to-rose-800 hover:from-rose-600 hover:to-amber-600 active:from-rose-800 active:to-amber-800 text-amber-50 font-bold text-xs uppercase tracking-widest rounded-full shadow-[0_4px_16px_rgba(180,70,40,0.4)] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 border border-amber-400/30"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Sending Code...
                        </>
                      ) : (
                        <>
                          Send Login Code
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-xs text-emerald-200 flex items-center justify-between shadow-inner">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Code sent to <strong>{email}</strong></span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setIsOtpSent(false); setOtpCode(''); }}
                        className="text-emerald-400 hover:text-emerald-200 underline font-semibold text-[11px]"
                      >
                        Change
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-amber-200/80 uppercase tracking-widest mb-1.5">
                        Enter 7-Digit Security Code
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-amber-400/60 absolute left-4 top-3.5" />
                        <input
                          type="text"
                          required
                          maxLength={7}
                          placeholder="e.g. 1234567"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.trim())}
                          className="w-full pl-11 pr-4 py-3 text-sm tracking-widest font-mono bg-[#0c1417] border border-amber-500/40 rounded-2xl focus:bg-[#101b1f] focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 text-center font-black text-amber-200 shadow-inner"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || otpCode.length < 4}
                      className="w-full py-3.5 px-6 bg-gradient-to-r from-rose-700 via-amber-700 to-rose-800 hover:from-rose-600 hover:to-amber-600 text-amber-50 font-bold text-xs uppercase tracking-widest rounded-full shadow-[0_4px_16px_rgba(180,70,40,0.4)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 border border-amber-400/30"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Verifying Code...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          Verify Code & Enter
                        </>
                      )}
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        disabled={resendTimer > 0 || loading}
                        onClick={handleSendEmailOtp}
                        className="text-xs font-semibold text-slate-400 hover:text-amber-300 disabled:opacity-50 transition-colors"
                      >
                        {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Didn't receive code? Resend"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <p className="text-xs text-slate-300 text-center font-medium">
                  Sign in instantly with your Google account. Zero passwords required!
                </p>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-[#0c1417] hover:bg-[#121d22] active:bg-[#090f12] border-2 border-amber-500/30 hover:border-amber-400 text-slate-100 font-bold text-xs rounded-full shadow-lg transition-all flex items-center justify-center gap-3"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  {loading ? 'Connecting with Google...' : 'Continue with Google'}
                </button>
              </div>
            )}

            {/* THE BARTERLY ECOSYSTEM SHOWCASE CARD */}
            <div className="mt-8 pt-6 border-t border-amber-500/20 bg-[#0e171b]/60 rounded-2xl p-4 border border-amber-500/10">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-amber-300 text-center mb-4">
                THE BARTERLY ECOSYSTEM
              </h3>
              
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-[#142025]/80 rounded-xl border border-amber-500/10 flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-teal-950/60 border border-teal-500/30 flex items-center justify-center mb-1.5">
                    <Globe className="w-4 h-4 text-teal-400" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-200 tracking-wide">GLOBAL NETWORK</span>
                  <span className="text-[9px] text-slate-400 leading-tight mt-0.5">Seamless Connections</span>
                </div>

                <div className="p-2 bg-[#142025]/80 rounded-xl border border-amber-500/10 flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-amber-950/60 border border-amber-500/30 flex items-center justify-center mb-1.5">
                    <Wrench className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-200 tracking-wide">SKILL POOL</span>
                  <span className="text-[9px] text-slate-400 leading-tight mt-0.5">Endless Categories</span>
                </div>

                <div className="p-2 bg-[#142025]/80 rounded-xl border border-amber-500/10 flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-rose-950/60 border border-rose-500/30 flex items-center justify-center mb-1.5">
                    <Shield className="w-4 h-4 text-rose-400" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-200 tracking-wide">SECURE TRUST</span>
                  <span className="text-[9px] text-slate-400 leading-tight mt-0.5">Verified Profiles</span>
                </div>
              </div>
            </div>

            {/* Bottom Security Footer */}
            <div className="pt-2 text-center flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              Automatic new member setup & passwordless authentication
            </div>
          </div>
        ) : (
          <form onSubmit={handleFinishOnboarding} className="space-y-5">
            {/* Step Progress Header */}
            <div className="border-b border-amber-500/20 pb-3 flex items-center justify-between">
              <div>
                <h2 className="font-headline font-extrabold text-base text-amber-100">
                  Member Onboarding Profile
                </h2>
                <p className="text-[11px] text-slate-400">Step 2 of 2: Set up your skill profile</p>
              </div>
              <span className="text-xs font-black text-rose-300 bg-rose-950/60 px-3 py-1 rounded-full border border-rose-700/50">
                New Member
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-amber-200/80 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-amber-400" /> Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Maya Lin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 text-xs bg-[#0c1417] border border-amber-500/30 rounded-2xl focus:bg-[#101b1f] focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 text-slate-100 transition-all font-medium"
              />
            </div>

            {/* Neighborhood & GPS Location Verification */}
            <div className="bg-[#0e171b]/80 p-4 rounded-2xl border border-amber-500/20 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-amber-200/80 uppercase tracking-widest mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" /> Neighborhood / District *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Downtown Brooklyn, Williamsburg, etc."
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full bg-[#142025] p-3 text-xs border border-amber-500/30 rounded-xl focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 text-slate-100 transition-all"
                />
              </div>

              {/* Real-time GPS Location Tracking */}
              <div className="pt-1">
                <span className="block text-[10px] font-black text-amber-400 uppercase tracking-widest mb-1.5">
                  GPS Verification (Radius Matching)
                </span>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFetchLocation}
                    disabled={locLoading}
                    className="px-4 py-2.5 text-[11px] font-bold rounded-xl flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-700/80 to-rose-700/80 hover:from-amber-600 hover:to-rose-600 text-amber-50 border border-amber-400/30 shadow-md transition-all disabled:opacity-50"
                  >
                    <Compass className={`w-3.5 h-3.5 text-amber-200 ${locLoading ? 'animate-spin' : ''}`} />
                    {locLoading ? 'Acquiring GPS...' : 'Auto-Detect via GPS'}
                  </button>

                  <div className="flex-1 flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg border ${
                      latitude !== null
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                    }`}>
                      {latitude !== null ? '✓ GPS Verified' : 'GPS Pending'}
                    </span>

                    <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg border ${
                      isAndroidDevice
                        ? 'bg-blue-950/60 text-blue-300 border-blue-500/40'
                        : 'bg-slate-900/60 text-slate-400 border-slate-700/40'
                    }`}>
                      {isAndroidDevice ? 'Android Device' : 'Web/Desktop'}
                    </span>
                  </div>
                </div>

                {locStatus && (
                  <p className="text-[11px] font-body text-slate-300 mt-2 p-2.5 bg-[#142025] rounded-xl border border-amber-500/20 leading-snug">
                    {locStatus}
                  </p>
                )}
              </div>
            </div>

            {/* Profile Integrity & Trust Checklist */}
            <div className="bg-amber-950/30 p-4 rounded-2xl border border-amber-500/20 space-y-3">
              <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-widest border-b border-amber-500/20 pb-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" /> Trust & Profile Integrity
              </label>

              <div className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="trust_agree"
                    checked={trustAgreement}
                    onChange={(e) => setTrustAgreement(e.target.checked)}
                    className="w-4 h-4 text-amber-500 rounded border-amber-500/40 focus:ring-amber-500 bg-[#0c1417] mt-0.5"
                  />
                  <label htmlFor="trust_agree" className="font-body text-[11px] leading-tight text-slate-300 cursor-pointer select-none">
                    I agree to trade skills strictly on a trust basis without money.
                  </label>
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="address_agree"
                    checked={addressMatchAgreement}
                    onChange={(e) => setAddressMatchAgreement(e.target.checked)}
                    className="w-4 h-4 text-amber-500 rounded border-amber-500/40 focus:ring-amber-500 bg-[#0c1417] mt-0.5"
                  />
                  <label htmlFor="address_agree" className="font-body text-[11px] leading-tight text-slate-300 cursor-pointer select-none">
                    I verify my neighborhood address matches my location.
                  </label>
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="skills_agree"
                    checked={skillAuthenticityAgreement}
                    onChange={(e) => setSkillAuthenticityAgreement(e.target.checked)}
                    className="w-4 h-4 text-amber-500 rounded border-amber-500/40 focus:ring-amber-500 bg-[#0c1417] mt-0.5"
                  />
                  <label htmlFor="skills_agree" className="font-body text-[11px] leading-tight text-slate-300 cursor-pointer select-none">
                    I confirm I possess the skills I offer to teach.
                  </label>
                </div>
              </div>

              {/* Barter Mode Radios */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-amber-500/20">
                <div>
                  <span className="block text-[10px] font-black text-amber-300 uppercase tracking-widest mb-1.5">
                    Preferred Mode
                  </span>
                  <div className="space-y-1">
                    {['in_person', 'online', 'either'].map(mode => (
                      <label key={mode} className="flex items-center gap-2 text-[11px] text-slate-300 capitalize cursor-pointer">
                        <input
                          type="radio"
                          name="barterPreference"
                          value={mode}
                          checked={barterPreference === mode}
                          onChange={(e) => setBarterPreference(e.target.value)}
                          className="w-3.5 h-3.5 text-amber-500 border-amber-500/40 focus:ring-amber-500 bg-[#0c1417]"
                        />
                        {mode.replace('_', ' ')}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[10px] font-black text-amber-300 uppercase tracking-widest mb-1.5">
                    Neighborhood Status
                  </span>
                  <div className="space-y-1">
                    {['resident', 'worker', 'visitor'].map(status => (
                      <label key={status} className="flex items-center gap-2 text-[11px] text-slate-300 capitalize cursor-pointer">
                        <input
                          type="radio"
                          name="neighborhoodStatus"
                          value={status}
                          checked={neighborhoodStatus === status}
                          onChange={(e) => setNeighborhoodStatus(e.target.value)}
                          className="w-3.5 h-3.5 text-amber-500 border-amber-500/40 focus:ring-amber-500 bg-[#0c1417]"
                        />
                        {status}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-[11px] font-bold text-amber-200/80 uppercase tracking-widest mb-1.5">
                Bio (Optional)
              </label>
              <textarea
                rows="2"
                placeholder="Share your background or what trades interest you..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-3 text-xs bg-[#0c1417] border border-amber-500/30 rounded-2xl focus:bg-[#101b1f] focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 text-slate-100 transition-all"
              />
            </div>

            {/* Skills Offered Section */}
            <div className="bg-rose-950/30 p-3.5 rounded-2xl border border-rose-500/30 space-y-2">
              <label className="block text-[11px] font-bold text-rose-300 uppercase tracking-widest flex items-center justify-between">
                <span>Skills You Offer (To Teach) *</span>
                <span className="text-[10px] font-normal text-rose-400">Added: {skillsOffered.length}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Guitar Lessons"
                  value={offeredInput}
                  onChange={(e) => setOfferedInput(e.target.value)}
                  className="flex-1 bg-[#142025] p-2.5 text-xs border border-rose-500/30 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
                <select
                  value={offeredCat}
                  onChange={(e) => setOfferedCat(e.target.value)}
                  className="bg-[#142025] p-2.5 text-xs border border-rose-500/30 rounded-xl text-slate-100 focus:outline-none"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button
                  type="button"
                  onClick={addOfferedSkill}
                  className="bg-rose-700 hover:bg-rose-600 text-amber-50 px-3 text-xs font-bold rounded-xl transition-colors flex items-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {skillsOffered.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 bg-[#142025] border border-rose-500/40 text-rose-200 px-2.5 py-1 text-xs font-medium rounded-xl shadow-sm">
                    {s.title} ({s.category})
                    <button type="button" onClick={() => removeOfferedSkill(i)} className="text-rose-400 hover:text-rose-200">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Skills Wanted Section */}
            <div className="bg-teal-950/30 p-3.5 rounded-2xl border border-teal-500/30 space-y-2">
              <label className="block text-[11px] font-bold text-teal-300 uppercase tracking-widest flex items-center justify-between">
                <span>Skills You Want (To Learn) *</span>
                <span className="text-[10px] font-normal text-teal-400">Added: {skillsWanted.length}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Spanish Practice"
                  value={wantedInput}
                  onChange={(e) => setWantedInput(e.target.value)}
                  className="flex-1 bg-[#142025] p-2.5 text-xs border border-teal-500/30 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                <select
                  value={wantedCat}
                  onChange={(e) => setWantedCat(e.target.value)}
                  className="bg-[#142025] p-2.5 text-xs border border-teal-500/30 rounded-xl text-slate-100 focus:outline-none"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button
                  type="button"
                  onClick={addWantedSkill}
                  className="bg-teal-700 hover:bg-teal-600 text-amber-50 px-3 text-xs font-bold rounded-xl transition-colors flex items-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {skillsWanted.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 bg-[#142025] border border-teal-500/40 text-teal-200 px-2.5 py-1 text-xs font-medium rounded-xl shadow-sm">
                    {s.title} ({s.category})
                    <button type="button" onClick={() => removeWantedSkill(i)} className="text-teal-400 hover:text-teal-200">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-rose-700 via-amber-700 to-rose-800 hover:from-rose-600 hover:to-amber-600 text-amber-50 font-bold text-xs uppercase tracking-widest rounded-full shadow-[0_4px_16px_rgba(180,70,40,0.4)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 border border-amber-400/30"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              {loading ? 'Saving Profile...' : 'Complete Profile & Find Matches'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
