import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import SkillBadge from './SkillBadge';
import { Sparkles, MapPin, Star, Send, Check, Calendar, Repeat, Linkedin } from 'lucide-react';

export default function MatchCard({ match }) {
  const { proposeTrade } = useStore();
  const [loading, setLoading] = useState(false);
  const [proposed, setProposed] = useState(false);
  
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');
  const [recurring, setRecurring] = useState(false);

  const handlePropose = async () => {
    setLoading(true);
    try {
      await proposeTrade(
        match.matchedUser._id,
        match.youOffer.title,
        match.theyOffer.title,
        scheduledAt || new Date(Date.now() + 86400000).toISOString(),
        recurring
      );
      setProposed(true);
    } catch (err) {
      alert(err.message || 'Failed to propose trade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-level-2 p-5 rounded-container relative bg-white overflow-hidden space-y-3">
      {/* Badge Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
        <div className="flex items-center gap-1.5 bg-red-100 text-primary px-2.5 py-1 rounded-full border border-primary/40 glow-pulse-amber">
          <Sparkles className="w-4 h-4 fill-primary" />
          <span className="font-label text-xs font-bold uppercase tracking-wider">
            Two-Sided Match ({match.matchPercentage}%)
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs font-bold text-secondary">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          <span>{match.matchedUser.neighborhood}</span>
        </div>
      </div>

      {/* Profile Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-headline font-bold text-lg text-on-surface flex items-center gap-2">
            {match.matchedUser.name}
            {match.matchedUser.averageRating !== undefined && (
              <span className="inline-flex items-center gap-0.5 text-xs font-label bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                {match.matchedUser.averageRating ? match.matchedUser.averageRating.toFixed(1) : 'New'}
              </span>
            )}
          </h3>
          {match.matchedUser.bio && (
            <p className="text-sm text-secondary line-clamp-2 mt-0.5">{match.matchedUser.bio}</p>
          )}
        </div>
        {match.matchedUser.linkedInId && (
          <a
            href={match.matchedUser.linkedInId.startsWith('http') ? match.matchedUser.linkedInId : `https://www.linkedin.com/in/${match.matchedUser.linkedInId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#0a66c2] hover:bg-[#084e96] text-white p-2 rounded-full text-xs font-bold flex items-center gap-1 transition-colors shadow-sm shrink-0"
            title="View LinkedIn Profile"
          >
            <Linkedin className="w-4 h-4 fill-current" />
          </a>
        )}
      </div>

      {/* Reciprocal Trade Breakdown */}
      <div className="bg-surface-container-low p-3.5 rounded-card border border-on-surface/20">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white p-2.5 rounded border border-gray-200">
            <span className="block font-label text-[10px] uppercase font-bold text-primary tracking-wider mb-1">
              You Give
            </span>
            <SkillBadge skill={match.youOffer} type="offered" />
          </div>

          <div className="bg-white p-2.5 rounded border border-gray-200">
            <span className="block font-label text-[10px] uppercase font-bold text-tertiary tracking-wider mb-1">
              You Get
            </span>
            <SkillBadge skill={match.theyOffer} type="wanted" />
          </div>
        </div>
      </div>

      {/* Optional Schedule Inputs */}
      {showScheduleForm && !proposed && (
        <div className="bg-blue-50 p-3 rounded-card border border-blue-200 space-y-2 text-xs">
          <div>
            <label className="block font-label text-[10px] uppercase font-bold text-tertiary mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Scheduled Date & Time
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full bg-white p-2 border border-gray-300 rounded font-body text-xs"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id={`recurring_${match.matchedUser._id}`}
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
            />
            <label htmlFor={`recurring_${match.matchedUser._id}`} className="font-label text-xs font-bold text-on-surface flex items-center gap-1 cursor-pointer">
              <Repeat className="w-3.5 h-3.5 text-purple-700" /> Weekly Recurring Trade (Generates 4 Sessions)
            </label>
          </div>
        </div>
      )}

      {/* Action Button */}
      {proposed ? (
        <button
          disabled
          className="w-full py-2.5 bg-green-600 text-white font-label font-bold text-sm rounded-btn border-2 border-on-surface flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          Trade Proposal Sent!
        </button>
      ) : (
        <div className="space-y-2">
          {!showScheduleForm && (
            <button
              type="button"
              onClick={() => setShowScheduleForm(true)}
              className="w-full btn-secondary py-1.5 text-xs font-label font-bold flex items-center justify-center gap-1 text-tertiary"
            >
              <Calendar className="w-3.5 h-3.5" /> Add Scheduled Date / Recurring
            </button>
          )}

          <button
            onClick={handlePropose}
            disabled={loading}
            className="w-full btn-primary py-2.5 rounded-btn font-label font-bold text-sm flex items-center justify-center gap-2 glow-pulse"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Proposing Trade...' : 'Propose Reciprocal Trade'}
          </button>
        </div>
      )}
    </div>
  );
}
