import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { loginWithEmail, registerWithEmail, loginWithGoogle } from '../services/firebase';
import { Repeat, Plus, Trash2, ShieldCheck, Sparkles, MapPin } from 'lucide-react';

const CATEGORIES = ['Music', 'Languages', 'Fitness', 'Tech & Coding', 'Culinary', 'Design', 'Crafts & DIY', 'Gardening', 'Tutoring'];

export default function AuthPage() {
  const { setAuthToken, syncUserProfile } = useStore();
  const [isRegister, setIsRegister] = useState(false);
  const [step, setStep] = useState('auth'); // 'auth' | 'onboarding'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auth credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firebaseUid, setFirebaseUid] = useState('');

  // Onboarding profile
  const [name, setName] = useState('');
  const [neighborhood, setNeighborhood] = useState('Downtown Brooklyn');
  const [bio, setBio] = useState('');
  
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

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      let res;
      if (isRegister) {
        res = await registerWithEmail(email, password);
      } else {
        res = await loginWithEmail(email, password);
      }
      setAuthToken(res.token, res.user.email);
      setFirebaseUid(res.user.uid);
      if (!name) setName(res.user.displayName || email.split('@')[0]);
      
      setStep('onboarding');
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
      const res = await loginWithGoogle();
      setAuthToken(res.token, res.user.email);
      setFirebaseUid(res.user.uid);
      setName(res.user.displayName || 'Google Member');
      setStep('onboarding');
    } catch (err) {
      setError(err.message || 'Google sign in failed');
    } finally {
      setLoading(false);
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
      setError('Please complete all required profile fields (Name, Neighborhood, Offered & Wanted Skills)');
      return;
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
        skillsWanted
      });
    } catch (err) {
      setError(err.message || 'Profile creation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-lg bg-white rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] p-6 sm:p-8">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-primary text-white rounded-btn border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b] mb-2">
            <Repeat className="w-6 h-6" />
          </div>
          <h1 className="font-headline font-extrabold text-2xl text-on-surface tracking-tight">
            BARTER<span className="text-primary">LY</span>
          </h1>
          <p className="font-body text-xs text-secondary mt-1">
            Persistent, direct two-sided skill swapping without money.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-primary text-primary text-xs font-semibold rounded-btn">
            {error}
          </div>
        )}

        {step === 'auth' ? (
          <div>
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
                  className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-2.5 rounded-btn font-label font-bold text-xs uppercase tracking-wider"
              >
                {loading ? 'Processing...' : isRegister ? 'Create Account' : 'Sign In'}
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
              Sign In with Google
            </button>

            <div className="text-center mt-4">
              <button
                onClick={() => setIsRegister(!isRegister)}
                className="font-label text-xs font-bold text-primary hover:underline"
              >
                {isRegister ? 'Already have an account? Sign In' : 'New to Barterly? Create an account'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFinishOnboarding} className="space-y-4">
            <h2 className="font-headline font-bold text-base text-on-surface border-b pb-2">
              Setup Your Swapper Profile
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

            <div>
              <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-primary" /> Neighborhood / District *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Downtown Brooklyn, Williamsburg, etc."
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full bg-surface-container-low p-2 text-xs font-body border border-on-surface/30 rounded-btn"
              />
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
