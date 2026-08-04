import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Star, X, CheckCircle, Award, CheckSquare, Clock, ThumbsUp, MessageSquare } from 'lucide-react';

const HIGHLIGHT_OPTIONS = [
  'Punctual & Prepared',
  'Great Teacher & Skilled',
  'Clear Communication',
  'Friendly & Respectful',
  'Would Trade Again'
];

const PEER_BADGE_OPTIONS = [
  '🏅 Master Teacher',
  '⚡ Punctual Pro',
  '🎨 Creative Genius',
  '💡 Clear Communicator',
  '🌟 Community Pillar'
];

export default function ReviewModal() {
  const { activeReviewTrade, closeReviewModal, submitReview, userProfile } = useStore();
  
  // Radio Question States
  const [punctuality, setPunctuality] = useState(5);
  const [skillQuality, setSkillQuality] = useState(5);
  const [communication, setCommunication] = useState(5);

  // Checkbox Highlights State
  const [selectedHighlights, setSelectedHighlights] = useState([
    'Punctual & Prepared',
    'Clear Communication',
    'Would Trade Again'
  ]);

  // Peer Endorsement Badge State
  const [awardedBadge, setAwardedBadge] = useState('🏅 Master Teacher');

  // Overall 5-Star Rating State
  const [overallRating, setOverallRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);

  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  if (!activeReviewTrade || !userProfile) return null;

  const isUserA = activeReviewTrade.isUserA || activeReviewTrade.userA === userProfile._id;
  const revieweeId = isUserA ? activeReviewTrade.userB : activeReviewTrade.userA;
  const partnerName = (isUserA ? activeReviewTrade.userBDetails?.name : activeReviewTrade.userADetails?.name) || 'Trade Partner';

  // Calculate real-time rating score based on sub-ratings & overall stars
  const calculatedScore = parseFloat(
    (((punctuality + skillQuality + communication + (hoverRating || overallRating)) / 4)).toFixed(1)
  );

  const toggleHighlight = (tag) => {
    if (selectedHighlights.includes(tag)) {
      setSelectedHighlights(selectedHighlights.filter(t => t !== tag));
    } else {
      setSelectedHighlights([...selectedHighlights, tag]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitReview({
        tradeId: activeReviewTrade._id,
        revieweeId,
        punctuality,
        skillQuality,
        communication,
        highlights: selectedHighlights,
        awardedBadge,
        overallRating,
        calculatedRating: calculatedScore,
        rating: calculatedScore,
        comment
      });
      closeReviewModal();
      alert(`Thank you! Feedback submitted. Trade rated ${calculatedScore} ★ & Badge awarded!`);
    } catch (err) {
      alert(err.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-container border-2 border-on-surface shadow-[6px_6px_0px_#1b1b1b] p-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="w-6 h-6 fill-green-100" />
            <div>
              <h3 className="font-headline font-bold text-lg text-on-surface leading-tight">Trade Feedback</h3>
              <p className="text-[11px] text-secondary font-label">Rate your trade session with {partnerName}</p>
            </div>
          </div>
          <button onClick={closeReviewModal} className="text-secondary hover:text-on-surface p-1 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Calculated Rating Score Display */}
          <div className="bg-amber-50 border-2 border-amber-300 p-3.5 rounded-card flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Award className="w-7 h-7 text-amber-600" />
              <div>
                <span className="block font-label text-xs uppercase font-bold text-amber-900">Calculated Trade Rating</span>
                <span className="text-[11px] text-amber-700">Derived from sub-scores & stars</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-btn shadow-sm text-sm">
              <Star className="w-4 h-4 fill-slate-950 text-slate-950" />
              <span>{calculatedScore} / 5.0</span>
            </div>
          </div>

          {/* Question 1: Punctuality & Timing (Radio options) */}
          <div className="bg-surface-container-low p-3.5 rounded-card border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-primary" />
              <label className="font-label text-xs font-bold text-on-surface uppercase">
                1. Punctuality & Schedule
              </label>
            </div>
            <div className="space-y-1.5 text-xs">
              {[
                { val: 5, label: '🟢 On Time / Early (5 Stars)' },
                { val: 4, label: '🟡 Minor Delay (4 Stars)' },
                { val: 3, label: '🟠 Significant Delay (3 Stars)' },
                { val: 1, label: '🔴 No Show / Extremely Late (1 Star)' }
              ].map((opt) => (
                <label key={opt.val} className="flex items-center gap-2.5 p-1.5 rounded hover:bg-white cursor-pointer transition-colors">
                  <input
                    type="radio"
                    name="punctuality"
                    value={opt.val}
                    checked={punctuality === opt.val}
                    onChange={() => setPunctuality(opt.val)}
                    className="accent-primary w-4 h-4 cursor-pointer"
                  />
                  <span className="font-body text-on-surface">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Question 2: Skill Quality & Value (Radio options) */}
          <div className="bg-surface-container-low p-3.5 rounded-card border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <ThumbsUp className="w-4 h-4 text-primary" />
              <label className="font-label text-xs font-bold text-on-surface uppercase">
                2. Skill Quality & Teaching Value
              </label>
            </div>
            <div className="space-y-1.5 text-xs">
              {[
                { val: 5, label: '🟢 Exceeded Expectations (5 Stars)' },
                { val: 4, label: '🟡 Satisfactory / Good (4 Stars)' },
                { val: 3, label: '🟠 Average / Needs Improvement (3 Stars)' },
                { val: 1, label: '🔴 Poor / Unskilled (1 Star)' }
              ].map((opt) => (
                <label key={opt.val} className="flex items-center gap-2.5 p-1.5 rounded hover:bg-white cursor-pointer transition-colors">
                  <input
                    type="radio"
                    name="skillQuality"
                    value={opt.val}
                    checked={skillQuality === opt.val}
                    onChange={() => setSkillQuality(opt.val)}
                    className="accent-primary w-4 h-4 cursor-pointer"
                  />
                  <span className="font-body text-on-surface">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Question 3: Communication & Respect (Radio options) */}
          <div className="bg-surface-container-low p-3.5 rounded-card border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <label className="font-label text-xs font-bold text-on-surface uppercase">
                3. Professionalism & Communication
              </label>
            </div>
            <div className="space-y-1.5 text-xs">
              {[
                { val: 5, label: '🟢 Very Respectful & Polite (5 Stars)' },
                { val: 4, label: '🟡 Good Communication (4 Stars)' },
                { val: 3, label: '🟠 Acceptable (3 Stars)' },
                { val: 1, label: '🔴 Disrespectful / Unprofessional (1 Star)' }
              ].map((opt) => (
                <label key={opt.val} className="flex items-center gap-2.5 p-1.5 rounded hover:bg-white cursor-pointer transition-colors">
                  <input
                    type="radio"
                    name="communication"
                    value={opt.val}
                    checked={communication === opt.val}
                    onChange={() => setCommunication(opt.val)}
                    className="accent-primary w-4 h-4 cursor-pointer"
                  />
                  <span className="font-body text-on-surface">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Question 4: Highlights / Badges (Checkboxes) */}
          <div className="bg-surface-container-low p-3.5 rounded-card border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <CheckSquare className="w-4 h-4 text-primary" />
              <label className="font-label text-xs font-bold text-on-surface uppercase">
                4. Positive Trade Highlights (Check all that apply)
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              {HIGHLIGHT_OPTIONS.map((tag) => {
                const checked = selectedHighlights.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleHighlight(tag)}
                    className={`flex items-center gap-2 p-2 rounded-btn border text-left transition-all ${
                      checked
                        ? 'bg-primary/10 border-primary text-primary font-bold shadow-sm'
                        : 'bg-white border-gray-300 text-secondary hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="accent-primary w-4 h-4 rounded"
                    />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question 5: Award Peer Endorsement Badge */}
          <div className="bg-surface-container-low p-3.5 rounded-card border border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-4 h-4 text-amber-600" />
              <label className="font-label text-xs font-bold text-on-surface uppercase">
                5. Award Peer Endorsement Badge
              </label>
            </div>
            <select
              value={awardedBadge || ''}
              onChange={(e) => setAwardedBadge(e.target.value)}
              className="w-full bg-white p-2.5 text-xs font-label font-bold border border-gray-300 rounded-btn focus:outline-none focus:border-primary"
            >
              <option value="">-- No Special Badge --</option>
              {PEER_BADGE_OPTIONS.map(badge => (
                <option key={badge} value={badge}>{badge}</option>
              ))}
            </select>
          </div>

          {/* Overall 5-Star Rating Selector */}
          <div className="flex flex-col items-center justify-center bg-surface-container-low p-4 rounded-card border border-gray-200">
            <span className="font-label text-xs uppercase font-bold text-secondary mb-2">
              Overall Experience (5-Star Picker)
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setOverallRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 hover:scale-110 transition-transform focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      (hoverRating || overallRating) >= star
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="font-label text-xs font-bold text-on-surface mt-2">
              {(hoverRating || overallRating) === 5 ? '🌟 Outstanding Trade!' : `${hoverRating || overallRating} / 5 Stars`}
            </span>
          </div>

          {/* Comment */}
          <div>
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
              Feedback Comment (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="Share additional feedback for your trade partner..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn focus:outline-none focus:border-primary"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200">
            <button
              type="button"
              onClick={closeReviewModal}
              className="btn-secondary px-4 py-2 text-xs font-label font-bold"
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-5 py-2 text-xs font-label font-bold"
            >
              {loading ? 'Submitting...' : 'Submit Feedback & Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
