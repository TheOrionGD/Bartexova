import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import { loginWithGoogle } from '../services/firebase';
import SkillBadge from '../components/SkillBadge';
import { User, MapPin, Star, Plus, Trash2, Check, ShieldCheck, AlertTriangle, Repeat, Image, Compass } from 'lucide-react';

const CATEGORIES = ['Music', 'Languages', 'Fitness', 'Tech & Coding', 'Culinary', 'Design', 'Crafts & DIY', 'Gardening', 'Tutoring'];

export default function ProfilePage() {
  const { userProfile, updateProfile, fetchCurrentUser } = useStore();
  const [reviews, setReviews] = useState([]);

  const [name, setName] = useState(userProfile?.name || '');
  const [neighborhood, setNeighborhood] = useState(userProfile?.neighborhood || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [skillsOffered, setSkillsOffered] = useState(userProfile?.skillsOffered || []);
  const [skillsWanted, setSkillsWanted] = useState(userProfile?.skillsWanted || []);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(userProfile?.profilePhotoUrl || '');
  const [phoneNumber, setPhoneNumber] = useState(userProfile?.phoneNumber || '');

  // Real-time location state & GPS fetcher
  const [latitude, setLatitude] = useState(userProfile?.latitude || null);
  const [longitude, setLongitude] = useState(userProfile?.longitude || null);
  const [locLoading, setLocLoading] = useState(false);
  const [locStatus, setLocStatus] = useState('');

  // Email & Google verification hooks
  const [otpCode, setOtpCode] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);

  const [offeredInput, setOfferedInput] = useState('');
  const [offeredCat, setOfferedCat] = useState('Music');
  const [wantedInput, setWantedInput] = useState('');
  const [wantedCat, setWantedCat] = useState('Languages');

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setNeighborhood(userProfile.neighborhood || '');
      setBio(userProfile.bio || '');
      setSkillsOffered(userProfile.skillsOffered || []);
      setSkillsWanted(userProfile.skillsWanted || []);
      setProfilePhotoUrl(userProfile.profilePhotoUrl || '');
      setPhoneNumber(userProfile.phoneNumber || '');
      setLatitude(userProfile.latitude || null);
      setLongitude(userProfile.longitude || null);
      if (userProfile.latitude && userProfile.longitude) {
        setLocStatus(`GPS Location set: ${userProfile.latitude.toFixed(4)}, ${userProfile.longitude.toFixed(4)}`);
      }

      if (userProfile._id) {
        api.getReviews(userProfile._id)
          .then(res => setReviews(res.reviews || []))
          .catch(err => console.warn('Failed to load reviews:', err));
      }
    }
  }, [userProfile]);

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

  // HTML5 Geolocation & Reverse Geocoder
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

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({
        name,
        neighborhood,
        bio,
        skillsOffered,
        skillsWanted,
        profilePhotoUrl,
        phoneNumber,
        latitude,
        longitude
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestEmailOtp = async () => {
    if (!userProfile?.email) {
      alert('No email found in profile');
      return;
    }
    setVerifyingEmail(true);
    try {
      await api.sendEmailOtp(userProfile.email);
      alert('Verification code sent to your email!');
      setShowOtpInput(true);
    } catch (err) {
      alert(`Request failed: ${err.message}`);
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleLinkGoogleAccount = async () => {
    if (!userProfile?.email) {
      alert('No Barterly account email found.');
      return;
    }
    setLinkingGoogle(true);
    try {
      let fallbackEmail = '';
      const res = await loginWithGoogle(userProfile.email);
      const googleEmail = res.user?.email || fallbackEmail || userProfile.email;

      if (googleEmail.trim().toLowerCase() !== userProfile.email.trim().toLowerCase()) {
        alert(`❌ Link Failed: Google account email (${googleEmail}) does not match your Barterly account email (${userProfile.email}). Account emails must match to enable Google login!`);
        return;
      }

      await api.linkGoogleAccount(googleEmail);
      alert(`✅ Google Account (${googleEmail}) successfully linked to your Barterly profile!`);
      await fetchCurrentUser();
    } catch (err) {
      alert(`Google account linking failed: ${err.message}`);
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!otpCode || otpCode.length < 6) {
      alert('Please enter the verification code');
      return;
    }
    setVerifyingEmail(true);
    try {
      await api.verifyProfileEmailOtp(otpCode);
      alert('Email verified successfully!');
      setShowOtpInput(false);
      setOtpCode('');
      await fetchCurrentUser(); // Refresh profile to get updated emailVerified status
    } catch (err) {
      alert(`Verification failed: ${err.message}`);
    } finally {
      setVerifyingEmail(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Denormalized Reputation Stats Card */}
      <div className="bg-white p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] space-y-4">
        <div className="flex items-start justify-between flex-wrap gap-4 border-b pb-4">
          <div className="flex items-center gap-4">
            {userProfile?.profilePhotoUrl ? (
              <img
                src={userProfile.profilePhotoUrl}
                alt="Profile"
                className="w-14 h-14 rounded-full border-2 border-on-surface object-cover shadow-[2px_2px_0px_#1b1b1b]"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-primary text-white font-headline font-extrabold text-2xl flex items-center justify-center border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b]">
                {name[0] || 'B'}
              </div>
            )}
            <div>
              <h2 className="font-headline font-extrabold text-xl text-on-surface flex items-center flex-wrap gap-2">
                {name}
                <span className={`text-[10px] font-label px-2.5 py-0.5 rounded border flex items-center gap-1 font-bold ${
                  userProfile?.badge === '100% Verified Trade Member'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-green-50 text-green-800 border-green-200'
                }`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {userProfile?.badge || 'Completed Profile'}
                </span>
              </h2>
              
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary mt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> {neighborhood}
                </span>

                {userProfile?.latitude !== undefined && userProfile?.latitude !== null && (
                  <span className="bg-surface-container px-2 py-0.5 rounded text-[10px] font-label font-bold text-on-surface border border-gray-300">
                    GPS: {userProfile.latitude.toFixed(4)}, {userProfile.longitude.toFixed(4)} 
                    {userProfile.isAndroidDevice ? ' (Android GPS Verified)' : ' (Web Verified)'}
                  </span>
                )}
              </div>

              {/* Integrity Checklist Summary */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[9px] font-label uppercase font-bold bg-blue-50 text-blue-800 border border-blue-200 px-1.5 py-0.2 rounded">
                  Preference: {userProfile?.barterPreference?.replace('_', ' ') || 'Either'}
                </span>
                <span className="text-[9px] font-label uppercase font-bold bg-purple-50 text-purple-800 border border-purple-200 px-1.5 py-0.2 rounded">
                  Status: {userProfile?.neighborhoodStatus || 'Resident'}
                </span>
                <span className="text-[9px] font-label uppercase font-bold bg-green-50 text-green-800 border border-green-200 px-1.5 py-0.2 rounded">
                  Verification: {userProfile?.verificationType?.replace('_', ' ') || 'Self Declared'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Cached Denormalized Aggregate Stats (cheaper MongoDB reads) */}
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-secondary tracking-wider block mb-2">
            Denormalized Member Reputation (Cached on MongoDB Document)
          </span>
          <div className="grid grid-cols-3 gap-3">
            {/* Stat 1: Average Rating */}
            <div className="bg-surface-container-low p-3 rounded-card border border-gray-300 text-center">
              <span className="block text-[10px] font-label uppercase font-bold text-secondary">Avg Rating</span>
              <div className="flex items-center justify-center gap-1 text-base font-headline font-extrabold text-amber-900 mt-1">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {userProfile?.averageRating !== undefined ? userProfile.averageRating : '5.0'}
              </div>
            </div>

            {/* Stat 2: Completed Trade Count */}
            <div className="bg-surface-container-low p-3 rounded-card border border-gray-300 text-center">
              <span className="block text-[10px] font-label uppercase font-bold text-secondary">Completed Trades</span>
              <div className="flex items-center justify-center gap-1 text-base font-headline font-extrabold text-on-surface mt-1">
                <Repeat className="w-4 h-4 text-primary" />
                {userProfile?.completedTradeCount || userProfile?.totalTradesCompleted || 0}
              </div>
            </div>

            {/* Stat 3: No-Show Rate (%) */}
            <div className="bg-surface-container-low p-3 rounded-card border border-gray-300 text-center">
              <span className="block text-[10px] font-label uppercase font-bold text-secondary">No-Show Rate</span>
              <div className="flex items-center justify-center gap-1 text-base font-headline font-extrabold text-red-900 mt-1">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                {userProfile?.noShowRate !== undefined ? `${userProfile.noShowRate}%` : '0.0%'}
              </div>
            </div>
          </div>
        </div>

        {/* Time-Banking Credits & Peer Badges Widget */}
        <div className="pt-3 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Time Credits Ledger */}
          <div className="bg-amber-50 p-4 rounded-card border border-amber-300 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs uppercase font-bold text-amber-900">Time-Banking Credit Balance</span>
              <span className="bg-amber-400 text-slate-950 font-bold text-xs px-2.5 py-0.5 rounded-full">
                {userProfile?.timeCredits !== undefined ? userProfile.timeCredits.toFixed(1) : '2.0'} Credits
              </span>
            </div>
            <p className="text-[11px] text-amber-800 font-body">
              Earn +1.0 Time Credit automatically every time you complete a trade session.
            </p>
            {userProfile?.creditLedger && userProfile.creditLedger.length > 0 && (
              <div className="text-[10px] text-amber-900 pt-1 space-y-0.5">
                <span className="font-bold block">Recent Activity:</span>
                {userProfile.creditLedger.slice(-2).map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>+1.0 Credit ({item.description || 'Completed Trade'})</span>
                    <span className="italic">{new Date(item.date).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Peer Skill Badges */}
          <div className="bg-purple-50 p-4 rounded-card border border-purple-300 space-y-2">
            <span className="font-label text-xs uppercase font-bold text-purple-900 block">
              Peer Skill Endorsements ({userProfile?.peerBadges?.length || 0})
            </span>
            {(!userProfile?.peerBadges || userProfile.peerBadges.length === 0) ? (
              <p className="text-[11px] text-purple-800 font-body italic">
                No peer badges awarded yet. Complete trades to earn badges from partners!
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {userProfile.peerBadges.map((badge, idx) => (
                  <span key={idx} className="bg-purple-200 text-purple-950 font-bold text-[11px] px-2.5 py-1 rounded-full border border-purple-300">
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verification & Trust Gates Widget */}
      <div className="bg-white p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] space-y-4">
        <h3 className="font-headline font-bold text-base text-on-surface border-b pb-2">
          🛡️ Trust & Safety Verification Gates
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-body">
          {/* Google Account & Email Verification card */}
          <div className="bg-surface-container-low p-4 rounded-card border border-gray-300 space-y-3">
            <span className="block font-label text-[10px] uppercase font-bold text-secondary">
              Google Account & Email Gate
            </span>
            
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                (userProfile?.googleLinked || userProfile?.emailVerified)
                  ? 'bg-green-100 text-green-800 border-green-300'
                  : 'bg-red-100 text-red-800 border-red-300'
              }`}>
                {(userProfile?.googleLinked || userProfile?.emailVerified)
                  ? (userProfile?.googleLinked ? 'Google Linked & Verified' : 'Email Verified')
                  : 'Unlinked / Unverified'}
              </span>
              {userProfile?.email && (
                <span className="text-secondary font-mono text-[11px]">{userProfile.email}</span>
              )}
            </div>

            <p className="text-[11px] text-secondary font-body">
              {(userProfile?.googleLinked || userProfile?.emailVerified)
                ? 'Your account email is verified and linked to Google. You can log in directly with Google in the future.'
                : 'Link your Google account (with matching email address) to verify your identity and enable 1-click Google Login in the future.'
              }
            </p>

            {!(userProfile?.googleLinked || userProfile?.emailVerified) && (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleLinkGoogleAccount}
                  disabled={linkingGoogle}
                  className="w-full btn-secondary py-2 text-xs font-label font-bold flex items-center justify-center gap-2 border-primary text-primary hover:bg-red-50 shadow-sm"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                  </svg>
                  {linkingGoogle ? 'Linking Google Account...' : 'Link Google Account'}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowOtpInput(!showOtpInput)}
                    className="text-[10px] text-secondary underline hover:text-on-surface"
                  >
                    {showOtpInput ? 'Hide Mail OTP fallback' : 'Or verify via Mail OTP fallback'}
                  </button>
                </div>

                {showOtpInput && (
                  <div className="space-y-2 pt-1 border-t">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="7-digit code"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="flex-1 bg-white p-2 text-xs border border-gray-300 rounded focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyEmailOtp}
                        disabled={verifyingEmail}
                        className="btn-primary px-3 py-1.5 text-xs font-label font-bold"
                      >
                        Verify
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleRequestEmailOtp}
                      disabled={verifyingEmail}
                      className="w-full btn-secondary py-1 text-[11px] font-label font-bold"
                    >
                      {verifyingEmail ? 'Sending...' : 'Send Mail OTP Code'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Profile Completeness Checklist Warning */}
        <div className="bg-amber-50 p-3.5 rounded border border-amber-200 text-xs">
          <p className="font-semibold text-amber-900">Trade Gating Requirements Checklist</p>
          <ul className="list-disc pl-4 mt-1 space-y-1 font-body text-[11px] text-amber-900">
            <li className={(userProfile?.emailVerified || userProfile?.googleLinked) ? 'text-green-800 line-through' : ''}>
              Google Account Linked / Email Address Verified
            </li>
            <li className={userProfile?.profilePhotoUrl ? 'text-green-800 line-through' : ''}>
              Profile photo URL uploaded
            </li>
            <li className={userProfile?.bio ? 'text-green-800 line-through' : ''}>
              Biography text completed
            </li>
            <li className={(userProfile?.skillsOffered && userProfile.skillsOffered.length > 0) ? 'text-green-800 line-through' : ''}>
              At least one skill listed under "Skills You Offer"
            </li>
          </ul>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSave} className="bg-white p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] space-y-5">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-headline font-bold text-base text-on-surface">Edit Profile & Listings</h3>
          {saved && (
            <span className="text-xs font-label font-bold text-green-700 bg-green-100 px-2.5 py-1 rounded border border-green-300 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Saved!
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-label text-xs font-bold text-on-surface uppercase flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" /> Neighborhood
              </label>
              <button
                type="button"
                onClick={handleFetchLocation}
                disabled={locLoading}
                className="text-[11px] font-label font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Compass className="w-3.5 h-3.5" />
                {locLoading ? 'Locating...' : 'Auto-Detect via GPS'}
              </button>
            </div>
            <input
              type="text"
              required
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="e.g. Williamsburg, Brooklyn"
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn focus:outline-none focus:border-primary"
            />
            {locStatus && (
              <p className="text-[10px] text-secondary font-mono mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-primary" /> {locStatus}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1 flex items-center gap-1">
              <Image className="w-3.5 h-3.5 text-primary" /> Profile Photo URL
            </label>
            <input
              type="text"
              value={profilePhotoUrl}
              onChange={(e) => setProfilePhotoUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn"
            />
          </div>

          <div>
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">Phone Number (Optional)</label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+919876543210"
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn"
            />
          </div>
        </div>

        <div>
          <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">Bio</label>
          <textarea
            rows="2"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn"
          />
        </div>

        {/* Skills Offered Manager */}
        <div className="bg-red-50 p-4 rounded-card border border-primary/30">
          <label className="block font-label text-xs font-bold text-primary uppercase mb-2">
            Skills You Offer
          </label>
          <div className="flex gap-2 mb-3">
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
            <button type="button" onClick={addOfferedSkill} className="btn-primary px-3 text-xs flex items-center">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skillsOffered.map((s, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 bg-white border border-primary text-primary px-2.5 py-1 text-xs font-semibold rounded-md">
                {s.title} ({s.category})
                <button type="button" onClick={() => removeOfferedSkill(i)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></button>
              </span>
            ))}
          </div>
        </div>

        {/* Skills Wanted Manager */}
        <div className="bg-blue-50 p-4 rounded-card border border-tertiary/30">
          <label className="block font-label text-xs font-bold text-tertiary uppercase mb-2">
            Skills You Want
          </label>
          <div className="flex gap-2 mb-3">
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
            <button type="button" onClick={addWantedSkill} className="btn-primary bg-tertiary hover:bg-blue-700 px-3 text-xs flex items-center">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skillsWanted.map((s, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 bg-white border border-tertiary text-tertiary px-2.5 py-1 text-xs font-semibold rounded-md">
                {s.title} ({s.category})
                <button type="button" onClick={() => removeWantedSkill(i)}><Trash2 className="w-3.5 h-3.5 text-red-600" /></button>
              </span>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary w-full py-2.5 rounded-btn font-label font-bold text-xs uppercase tracking-wider"
        >
          {saving ? 'Saving...' : 'Save Profile Updates'}
        </button>
      </form>

      {/* Received Reviews List */}
      <div className="bg-white p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b]">
        <h3 className="font-headline font-bold text-base text-on-surface mb-3 border-b pb-2">
          Received Member Reviews ({reviews.length})
        </h3>
        {reviews.length === 0 ? (
          <p className="text-xs text-secondary italic">No reviews yet. Complete your first skill trade to earn star ratings!</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r, i) => (
              <div key={i} className="bg-surface-container-low p-3.5 rounded-card border border-gray-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-on-surface">{r.reviewerName}</span>
                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {r.calculatedRating || r.rating}/5.0
                  </span>
                </div>

                {r.highlights && r.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.highlights.map((h, idx) => (
                      <span key={idx} className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded border border-primary/30">
                        ✓ {h}
                      </span>
                    ))}
                  </div>
                )}

                {r.comment && <p className="text-secondary font-body italic mt-1 text-[11px]">"{r.comment}"</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
