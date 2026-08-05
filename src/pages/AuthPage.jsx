import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { loginWithGoogle, isInitialized } from '../services/firebase';
import { api } from '../services/api';
import { Repeat, Plus, Trash2, ShieldCheck, Sparkles, MapPin, Compass, CheckCircle2 } from 'lucide-react';

const CATEGORIES = ['Music', 'Languages', 'Fitness', 'Tech & Coding', 'Culinary', 'Design', 'Crafts & DIY', 'Gardening', 'Tutoring'];

export default function AuthPage({ onAuthSuccess }) {
  const { setAuthToken, syncUserProfile } = useStore();
  const [step, setStep] = useState('auth'); // 'auth' | 'onboarding'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auth credentials
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState('');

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
  const [trustAgreement, setTrustAgreement] = useState(false);
  const [addressMatchAgreement, setAddressMatchAgreement] = useState(false);
  const [skillAuthenticityAgreement, setSkillAuthenticityAgreement] = useState(false);
  const [barterPreference, setBarterPreference] = useState('either');
  const [neighborhoodStatus, setNeighborhoodStatus] = useState('resident');
  const [verificationType, setVerificationType] = useState('self_declared');
  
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

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (!isOtpSent) {
        await api.sendEmailOtp(email);
        setIsOtpSent(true);
      } else {
        const res = await api.verifyEmailOtp(email, otpCode);
        setAuthToken(res.token, res.user.email);
        setFirebaseUid(res.user.uid);
        try {
          const profile = await api.getMe();
          // Skip onboarding directly since profile already exists
          useStore.setState({ userProfile: profile });
          if (onAuthSuccess) onAuthSuccess();
        } catch (err) {
          if (!name) setName(res.user.name || email.split('@')[0]);
          setStep('onboarding');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      let targetEmail = email;
      let res;
      try {
        res = await loginWithGoogle(targetEmail);
      } catch (firstErr) {
        if (firstErr.message === 'MISSING_FALLBACK_EMAIL') {
          targetEmail = window.prompt("Enter your Google Email address for instant sign-in:");
          if (!targetEmail || !targetEmail.includes('@')) {
            throw new Error('Please enter your email in the box above to complete sign-in.');
          }
          res = await api.googleFallback(targetEmail);
        } else {
          throw firstErr;
        }
      }

      const userEmail = res.user?.email || res.user?.googleEmail || targetEmail || 'google.user@barterly.org';
      const userUid = res.user?.uid || res.user?.firebaseUid;
      setAuthToken(res.token, userEmail);
      if (userUid) setFirebaseUid(userUid);
      try {
        const profile = await api.getMe();
        // Skip onboarding directly since profile already exists
        useStore.setState({ userProfile: profile });
        if (onAuthSuccess) onAuthSuccess();
      } catch (err) {
        setName(res.user?.displayName || res.user?.name || userEmail.split('@')[0] || 'Google Member');
        setStep('onboarding');
      }
    } catch (err) {
      if (err.message?.includes('missing initial state') || err.message?.includes('storage-partitioned')) {
        setError('Browser storage isolation detected. Please type your email in the EMAIL ADDRESS box above and click Sign In!');
      } else {
        setError(err.message || 'Google sign in failed');
      }
    } finally {
      setLoading(false);
    }
  };

  // HTML5 Location Fetcher
  const handleFetchLocation = () => {
    if (!navigator.geolocation) {
      setLocStatus('Geolocation is not supported by your browser.');
      return;
    }
    setLocLoading(true);
    setLocStatus('Fetching GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lon);
        setLocLoading(false);
        setLocStatus(`GPS Location Detected: ${lat.toFixed(4)}, ${lon.toFixed(4)}`);

        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await response.json();
          if (data && data.address) {
            const area = data.address.neighbourhood || data.address.suburb || data.address.city_district || data.address.town || data.address.city || data.address.county;
            if (area) {
              setNeighborhood(area);
            }
          }
        } catch (error) {
          console.error("Error reverse geocoding:", error);
        }
      },
      (err) => {
        setLocLoading(false);
        setLocStatus(`GPS Error: ${err.message || 'Permission Denied'}`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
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
      setError('Please complete all required profile fields (Name, Neighborhood, Offered & Wanted Skills)');
      return;
    }
    
    // Integrity-based status badge calculation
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
    <div className="min-h-screen bg-background flex flex-col justify-start items-center">
      {/* 1.5 cm Blank Off-White Top Layer Before Header */}
      <div className="top-blank-offwhite-layer pointer-events-none select-none sticky top-0 z-50" aria-hidden="true" />
      
      <div className="w-full max-w-lg bg-white rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] p-6 sm:p-8 my-6 mx-4 sm:mx-auto">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <img
            src="/barterly-icon.png"
            alt="Barterly"
            className="w-12 h-12 rounded-[14px] border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b] mb-2 object-cover"
          />
          <h1 className="font-headline font-extrabold text-2xl text-on-surface tracking-tight">
            BARTER<span className="text-primary">LY</span>
          </h1>
          <p className="font-body text-xs text-secondary mt-1">
            Persistent, direct two-sided skill trading without money.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-primary text-primary text-xs font-semibold rounded-btn">
            {error}
          </div>
        )}

        {step === 'auth' ? (
          <div>
            <div className="mb-4 bg-primary/10 border border-primary/30 p-3 rounded-btn text-xs text-on-surface">
              <p className="font-bold font-headline text-primary mb-0.5">✨ Sign In or Register New Account</p>
              <p className="font-body text-[11px] text-secondary">
                Enter your email address or use Google Sign-In below. If you are a new user, your Barterly account will be created automatically!
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isOtpSent}
                  className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary disabled:opacity-50"
                />
              </div>

              {isOtpSent && (
                <div>
                  <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
                    7-Digit Login Code
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1234567"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-2.5 rounded-btn font-label font-bold text-xs uppercase tracking-wider"
              >
                {loading ? 'Processing...' : isOtpSent ? 'Verify Code & Sign In / Register' : 'Send Code (Sign In / Register)'}
              </button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-2 text-secondary font-label">OR</span>
              </div>
            </div>

            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full btn-secondary py-2.5 rounded-btn font-label font-bold text-xs flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Sign In / Register with Google
            </button>

            <div className="text-center mt-4">
              <span className="font-label text-xs font-bold text-primary">
                Automatic new account registration & passwordless login
              </span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFinishOnboarding} className="space-y-4">
            <h2 className="font-headline font-bold text-base text-on-surface border-b pb-2">
              Setup Your Member Profile
            </h2>

            <div>
              <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Maya Lin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-surface-container-low p-2 text-xs font-body border border-on-surface/30 rounded-btn"
              />
            </div>

            {/* Neighborhood & GPS Location Verification */}
            <div className="bg-surface-container-low p-3.5 rounded-card border border-on-surface/20 space-y-3">
              <div>
                <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> Neighborhood / District *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Downtown Brooklyn, Williamsburg, etc."
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full bg-white p-2 text-xs font-body border border-gray-300 rounded"
                />
              </div>

              {/* Real-time GPS Location Tracking */}
              <div className="pt-1">
                <span className="block font-label text-[10px] font-bold text-secondary uppercase tracking-wider mb-1">
                  GPS Verification (Direct Radius Matching)
                </span>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFetchLocation}
                    disabled={locLoading}
                    className="btn-secondary px-3 py-1.5 text-[11px] font-bold rounded flex items-center justify-center gap-1 bg-white hover:bg-gray-50 border border-on-surface"
                  >
                    <Compass className="w-3.5 h-3.5 text-primary animate-spin-slow" />
                    {locLoading ? 'Acquiring GPS...' : 'Detect GPS Location'}
                  </button>

                  <div className="flex-1 flex items-center gap-1.5">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      latitude !== null
                        ? 'bg-green-50 text-green-800 border-green-300'
                        : 'bg-yellow-50 text-yellow-800 border-yellow-300'
                    }`}>
                      {latitude !== null ? 'GPS Connected' : 'GPS Pending'}
                    </span>

                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                      isAndroidDevice
                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                        : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}>
                      {isAndroidDevice ? 'Android Device Verified' : 'Web/Other Device'}
                    </span>
                  </div>
                </div>

                {locStatus && (
                  <p className="text-[10px] font-body text-secondary mt-1.5 italic bg-white p-1 rounded border border-gray-100">
                    {locStatus}
                  </p>
                )}
              </div>
            </div>

            {/* Profile Integrity & Trust Verification Checklist */}
            <div className="bg-amber-50/50 p-3.5 rounded-card border border-amber-200 space-y-3.5">
              <label className="block font-label text-xs font-bold text-amber-900 uppercase tracking-wide border-b border-amber-200 pb-1">
                🛡️ Trust & Profile Integrity Verification
              </label>

              {/* Checkboxes */}
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="trust_agree"
                    checked={trustAgreement}
                    onChange={(e) => setTrustAgreement(e.target.checked)}
                    className="w-4 h-4 text-primary rounded border-amber-300 focus:ring-primary mt-0.5"
                  />
                  <label htmlFor="trust_agree" className="font-body text-[11px] leading-tight text-amber-900 cursor-pointer select-none">
                    I agree to trade skills strictly on a trust basis without money.
                  </label>
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="address_agree"
                    checked={addressMatchAgreement}
                    onChange={(e) => setAddressMatchAgreement(e.target.checked)}
                    className="w-4 h-4 text-primary rounded border-amber-300 focus:ring-primary mt-0.5"
                  />
                  <label htmlFor="address_agree" className="font-body text-[11px] leading-tight text-amber-900 cursor-pointer select-none">
                    I verify my neighborhood address matches my GPS location.
                  </label>
                </div>

                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="skills_agree"
                    checked={skillAuthenticityAgreement}
                    onChange={(e) => setSkillAuthenticityAgreement(e.target.checked)}
                    className="w-4 h-4 text-primary rounded border-amber-300 focus:ring-primary mt-0.5"
                  />
                  <label htmlFor="skills_agree" className="font-body text-[11px] leading-tight text-amber-900 cursor-pointer select-none">
                    I confirm I possess the skills I offer to teach.
                  </label>
                </div>
              </div>

              {/* Radios for Preference */}
              <div className="pt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-amber-200/60">
                <div>
                  <span className="block font-label text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-1.5">
                    Preferred Mode of Bartering
                  </span>
                  <div className="space-y-1">
                    {['in_person', 'online', 'either'].map(mode => (
                      <div key={mode} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="barterPreference"
                          id={`pref_${mode}`}
                          value={mode}
                          checked={barterPreference === mode}
                          onChange={(e) => setBarterPreference(e.target.value)}
                          className="w-3.5 h-3.5 text-primary border-amber-300 focus:ring-primary"
                        />
                        <label htmlFor={`pref_${mode}`} className="font-body text-[11px] text-amber-900 capitalize cursor-pointer">
                          {mode.replace('_', ' ')}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block font-label text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-1.5">
                    Neighborhood Status
                  </span>
                  <div className="space-y-1">
                    {['resident', 'worker', 'visitor'].map(status => (
                      <div key={status} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="neighborhoodStatus"
                          id={`status_${status}`}
                          value={status}
                          checked={neighborhoodStatus === status}
                          onChange={(e) => setNeighborhoodStatus(e.target.value)}
                          className="w-3.5 h-3.5 text-primary border-amber-300 focus:ring-primary"
                        />
                        <label htmlFor={`status_${status}`} className="font-body text-[11px] text-amber-900 capitalize cursor-pointer">
                          {status}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Verification Type Radio */}
              <div className="pt-2 border-t border-amber-200/60">
                <span className="block font-label text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-1.5">
                  Profile Verification Type
                </span>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {[
                    { id: 'government_id', label: 'Government ID' },
                    { id: 'community_reference', label: 'Community Reference' },
                    { id: 'self_declared', label: 'Self-Declared (Unverified)' }
                  ].map(item => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="verificationType"
                        id={`ver_${item.id}`}
                        value={item.id}
                        checked={verificationType === item.id}
                        onChange={(e) => setVerificationType(e.target.value)}
                        className="w-3.5 h-3.5 text-primary border-amber-300 focus:ring-primary"
                      />
                      <label htmlFor={`ver_${item.id}`} className="font-body text-[11px] text-amber-900 cursor-pointer">
                        {item.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
                Bio (Optional)
              </label>
              <textarea
                rows="2"
                placeholder="What are your passions or trade interests?"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-surface-container-low p-2 text-xs font-body border border-on-surface/30 rounded-btn"
              />
            </div>

            {/* Skills Offered Section */}
            <div className="bg-red-50 p-3 rounded-card border border-primary/30">
              <label className="block font-label text-xs font-bold text-primary uppercase mb-2">
                Skills You Offer (To Teach/Give)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Guitar Lessons"
                  value={offeredInput}
                  onChange={(e) => setOfferedInput(e.target.value)}
                  className="flex-1 bg-white p-2 text-xs border border-gray-300 rounded"
                />
                <select
                  value={offeredCat}
                  onChange={(e) => setOfferedCat(e.target.value)}
                  className="bg-white p-2 text-xs border border-gray-300 rounded"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button
                  type="button"
                  onClick={addOfferedSkill}
                  className="btn-primary px-3 text-xs flex items-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsOffered.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1 bg-white border border-primary text-primary px-2 py-0.5 text-xs font-semibold rounded">
                    {s.title} ({s.category})
                    <button type="button" onClick={() => removeOfferedSkill(i)}><Trash2 className="w-3 h-3 text-red-600" /></button>
                  </span>
                ))}
              </div>
            </div>

            {/* Skills Wanted Section */}
            <div className="bg-blue-50 p-3 rounded-card border border-tertiary/30">
              <label className="block font-label text-xs font-bold text-tertiary uppercase mb-2">
                Skills You Want (To Learn/Receive)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. Spanish Practice"
                  value={wantedInput}
                  onChange={(e) => setWantedInput(e.target.value)}
                  className="flex-1 bg-white p-2 text-xs border border-gray-300 rounded"
                />
                <select
                  value={wantedCat}
                  onChange={(e) => setWantedCat(e.target.value)}
                  className="bg-white p-2 text-xs border border-gray-300 rounded"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button
                  type="button"
                  onClick={addWantedSkill}
                  className="btn-primary bg-tertiary hover:bg-blue-700 px-3 text-xs flex items-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsWanted.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1 bg-white border border-tertiary text-tertiary px-2 py-0.5 text-xs font-semibold rounded">
                    {s.title} ({s.category})
                    <button type="button" onClick={() => removeWantedSkill(i)}><Trash2 className="w-3 h-3 text-red-600" /></button>
                  </span>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 rounded-btn font-label font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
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
