import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import SkillBadge from '../components/SkillBadge';
import { User, MapPin, Star, Plus, Trash2, Check, ShieldCheck, AlertTriangle, Repeat } from 'lucide-react';

const CATEGORIES = ['Music', 'Languages', 'Fitness', 'Tech & Coding', 'Culinary', 'Design', 'Crafts & DIY', 'Gardening', 'Tutoring'];

export default function ProfilePage() {
  const { userProfile, updateProfile, fetchCurrentUser } = useStore();
  const [reviews, setReviews] = useState([]);

  const [name, setName] = useState(userProfile?.name || '');
  const [neighborhood, setNeighborhood] = useState(userProfile?.neighborhood || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [skillsOffered, setSkillsOffered] = useState(userProfile?.skillsOffered || []);
  const [skillsWanted, setSkillsWanted] = useState(userProfile?.skillsWanted || []);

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
        skillsWanted
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Denormalized Reputation Stats Card */}
      <div className="bg-white p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-4 border-b pb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary text-white font-headline font-extrabold text-2xl flex items-center justify-center border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b]">
              {name[0] || 'B'}
            </div>
            <div>
              <h2 className="font-headline font-extrabold text-xl text-on-surface flex items-center gap-2">
                {name}
                <span className="text-xs font-label bg-green-100 text-green-800 px-2 py-0.5 rounded border border-green-300 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-700" /> Persistent Swapper
                </span>
              </h2>
              <p className="text-xs font-body text-secondary flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-primary" /> {neighborhood}
              </p>
            </div>
          </div>
        </div>

        {/* 3 Cached Denormalized Aggregate Stats (cheaper MongoDB reads) */}
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-secondary tracking-wider block mb-2">
            Denormalized Swapper Reputation (Cached on MongoDB Document)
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
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">Neighborhood</label>
            <input
              type="text"
              required
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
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
          Received Swapper Reviews ({reviews.length})
        </h3>
        {reviews.length === 0 ? (
          <p className="text-xs text-secondary italic">No reviews yet. Complete your first skill trade to earn star ratings!</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r, i) => (
              <div key={i} className="bg-surface-container-low p-3 rounded-card border border-gray-200 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-on-surface">{r.reviewerName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {r.rating}/5
                  </span>
                </div>
                {r.comment && <p className="text-secondary font-body mt-1">"{r.comment}"</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
