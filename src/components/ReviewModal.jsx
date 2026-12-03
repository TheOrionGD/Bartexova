import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Star, X, CheckCircle, Award, ShieldCheck, Clock, ThumbsUp, MessageSquare, Lock, Globe, Sparkles, ArrowRight, Check } from 'lucide-react';

const DYNAMIC_SKILL_TAGS = [
  'Clear Explainer',
  'Technical Pro',
  'Super Patient',
  'Punctual & Prepared',
  'Great Energy',
  'Above & Beyond',
  'Friendly & Respectful',
  'Project Ready'
];

const PROMPT_STARTERS = [
  'Explained concepts clearer than online tutorials!',
  'Super patient, structured, and encouraging.',
  'Punctual, friendly, and delivered great value.',
  'Highly skilled and very generous with knowledge.'
];

export default function ReviewModal() {
  const { activeReviewTrade, closeReviewModal, submitReview, userProfile } = useStore();
  
  // Step State: 1 = Private Audit, 2 = Public Endorsement
  const [step, setStep] = useState(1);

  // --- Step 1: Private Audit States ---
  const [punctuality, setPunctuality] = useState(5);
  const [skillQuality, setSkillQuality] = useState(5);
  const [communication] = useState(5);
  const [safetyMet, setSafetyMet] = useState(true);
  const [privateNotes, setPrivateNotes] = useState('');

  // --- Step 2: Public Endorsement States ---
  const [publicRating, setPublicRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState(['Clear Explainer', 'Punctual & Prepared']);
  const [testimonialText, setTestimonialText] = useState('');

  const [loading, setLoading] = useState(false);

  if (!activeReviewTrade || !userProfile) return null;

  const isUserA = activeReviewTrade.isUserA || activeReviewTrade.userA === userProfile._id;
  const revieweeId = isUserA ? activeReviewTrade.userB : activeReviewTrade.userA;
  const partnerName = (isUserA ? activeReviewTrade.userBDetails?.name : activeReviewTrade.userADetails?.name) || 'Trade Partner';
  const skillTraded = activeReviewTrade.requestedFromTarget || activeReviewTrade.offeredByMe || 'Skill Exchange';

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      if (selectedTags.length < 4) {
        setSelectedTags([...selectedTags, tag]);
      }
    }
  };

  const handleNextToPublic = () => {
    setStep(2);
  };

  const handleSubmitBoth = async (includePublic = true) => {
    setLoading(true);
    try {
      const calculatedScore = parseFloat(
        (((punctuality + skillQuality + communication + (includePublic ? publicRating : 5)) / 4)).toFixed(1)
      );

      const payload = {
        tradeId: activeReviewTrade._id,
        revieweeId,
        rating: calculatedScore,
        calculatedRating: calculatedScore,
        punctuality,
        skillQuality,
        communication,
        highlights: includePublic ? selectedTags : [],
        comment: includePublic ? testimonialText : '',
        isPublic: includePublic,

        // Structured Dual Feedback Payload
        privateFeedback: {
          punctuality,
          skillQuality,
          communication,
          safetyMet,
          notes: privateNotes
        },

        publicEndorsement: includePublic ? {
          publicRating,
          selectedTags,
          testimonialText,
          isPublic: true
        } : null
      };

      await submitReview(payload);
      closeReviewModal();
      if (includePublic) {
        alert(`🎉 Thank you! Your public endorsement & private feedback for ${partnerName} have been recorded!`);
      } else {
        alert(`🔒 Private feedback submitted safely. Thank you for keeping Bartexova reliable!`);
      }
    } catch (err) {
      alert(err.message || 'Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl border-2 border-slate-900 shadow-[8px_8px_0px_#0f172a] p-6 max-h-[92vh] overflow-y-auto relative">
        
        {/* Step Indicator Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-5">
          <div className="flex items-center gap-2">
            <div className={`px-2.5 py-1 rounded-full text-xs font-bold font-label flex items-center gap-1.5 ${
              step === 1 ? 'bg-slate-900 text-white' : 'bg-emerald-600 text-white'
            }`}>
              {step === 1 ? <Lock className="w-3.5 h-3.5 text-blue-300" /> : <Globe className="w-3.5 h-3.5 text-emerald-200" />}
              <span>Step {step} of 2</span>
            </div>
            <span className="text-xs font-label font-bold text-gray-500">
              {step === 1 ? '🔒 Private Platform Audit' : '🌐 Public Skill Endorsement'}
            </span>
          </div>

          <button onClick={closeReviewModal} className="text-gray-400 hover:text-slate-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: PRIVATE TRADE AUDIT */}
        {step === 1 && (
          <div className="space-y-5 animate-slide-in">
            <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-start gap-3 shadow-sm">
              <ShieldCheck className="w-6 h-6 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-headline font-bold text-base text-white leading-snug">Private Experience Audit</h3>
                <p className="text-xs text-slate-300 font-body mt-0.5">
                  Your answers are <strong>100% confidential</strong> and strictly visible to Bartexova Safety Admins to improve matching quality.
                </p>
              </div>
            </div>

            {/* Punctuality */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-slate-700" />
                <label className="font-label text-xs font-bold text-slate-800 uppercase tracking-wide">
                  1. Punctuality & Attendance
                </label>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { val: 5, label: '🟢 On Time / Early (5 Stars)' },
                  { val: 4, label: '🟡 Minor Delay under 10 mins (4 Stars)' },
                  { val: 3, label: '🟠 Significant Delay (3 Stars)' },
                  { val: 1, label: '🔴 No-Show or Unannounced Cancel (1 Star)' }
                ].map((opt) => (
                  <label key={opt.val} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all border ${
                    punctuality === opt.val ? 'bg-white border-slate-900 font-bold shadow-xs' : 'bg-transparent border-transparent hover:bg-white/60'
                  }`}>
                    <input
                      type="radio"
                      name="punctuality"
                      value={opt.val}
                      checked={punctuality === opt.val}
                      onChange={() => setPunctuality(opt.val)}
                      className="accent-slate-900 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-slate-800">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Skill Delivery & Quality */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <ThumbsUp className="w-4 h-4 text-slate-700" />
                <label className="font-label text-xs font-bold text-slate-800 uppercase tracking-wide">
                  2. Skill Delivery & Value ({skillTraded})
                </label>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { val: 5, label: '🟢 Exceeded Expectations (5 Stars)' },
                  { val: 4, label: '🟡 Good / Delivered as Promised (4 Stars)' },
                  { val: 3, label: '🟠 Average / Needs Improvement (3 Stars)' },
                  { val: 1, label: '🔴 Unskilled / Low Effort (1 Star)' }
                ].map((opt) => (
                  <label key={opt.val} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all border ${
                    skillQuality === opt.val ? 'bg-white border-slate-900 font-bold shadow-xs' : 'bg-transparent border-transparent hover:bg-white/60'
                  }`}>
                    <input
                      type="radio"
                      name="skillQuality"
                      value={opt.val}
                      checked={skillQuality === opt.val}
                      onChange={() => setSkillQuality(opt.val)}
                      className="accent-slate-900 w-4 h-4 cursor-pointer"
                    />
                    <span className="text-slate-800">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Safety & Respect Checklist */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <label className="font-label text-xs font-bold text-slate-800 uppercase tracking-wide">
                    3. Safety & Respect Audit
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={safetyMet}
                  onChange={(e) => setSafetyMet(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span className="text-xs text-slate-800 font-medium">
                  {partnerName} maintained respectful, safe, and professional communication throughout the session.
                </span>
              </label>
            </div>

            {/* Private Admin Notes */}
            <div>
              <label className="block font-label text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                Private Admin Notes (Optional)
              </label>
              <textarea
                rows="2"
                placeholder="Discreet notes for Bartexova match quality admins..."
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
                className="w-full bg-slate-50 p-3 text-xs font-body border border-slate-300 rounded-xl focus:outline-none focus:border-slate-900 focus:bg-white"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <button
                type="button"
                onClick={() => handleSubmitBoth(false)}
                disabled={loading}
                className="text-xs font-label font-semibold text-slate-500 hover:text-slate-800 underline"
              >
                Submit Private Audit Only
              </button>
              <button
                type="button"
                onClick={handleNextToPublic}
                className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-label text-xs font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                <span>Next: Public Endorsement</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PUBLIC SKILL ENDORSEMENT */}
        {step === 2 && (
          <div className="space-y-5 animate-slide-in">
            {/* Celebratory Banner */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 rounded-xl border border-emerald-500 shadow-md">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                <h3 className="font-headline font-bold text-base text-white">Public Skill Endorsement</h3>
              </div>
              <p className="text-xs text-emerald-100 font-body">
                Give <strong>@{partnerName}</strong> a public shout-out! Endorsements appear on their public profile to build trust across the community.
              </p>
            </div>

            {/* Public Star Rating Picker */}
            <div className="flex flex-col items-center justify-center bg-emerald-50/60 p-4 rounded-xl border border-emerald-200">
              <span className="font-label text-xs uppercase font-bold text-emerald-900 mb-2">
                Public Endorsement Score
              </span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setPublicRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 hover:scale-125 transition-transform focus:outline-none"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        (hoverRating || publicRating) >= star
                          ? 'fill-amber-400 text-amber-500 drop-shadow-sm'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="font-label text-xs font-bold text-emerald-800 mt-2">
                {(hoverRating || publicRating) === 5 ? '🌟 Exceptional Skill & Experience!' : `${hoverRating || publicRating} / 5 Stars`}
              </span>
            </div>

            {/* Quick Skill Tag Chips */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <label className="font-label text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" />
                  Highlight Strengths (Tap to Select)
                </label>
                <span className="text-[10px] text-gray-500 font-mono">{selectedTags.length}/4 selected</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {DYNAMIC_SKILL_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs font-label font-bold border transition-all flex items-center gap-1.5 ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm scale-105'
                          : 'bg-white text-slate-700 border-gray-300 hover:border-slate-400 hover:bg-slate-100'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white" />}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Short Written Testimonial */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-label text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Public Testimonial (Optional)
                </label>
                <span className="text-[10px] text-gray-400 font-mono">{testimonialText.length}/300</span>
              </div>

              {/* Prompt Starters */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 no-scrollbar">
                {PROMPT_STARTERS.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setTestimonialText(prompt)}
                    className="text-[11px] font-body bg-slate-100 hover:bg-emerald-100 hover:text-emerald-900 text-slate-600 px-2.5 py-1 rounded-lg shrink-0 transition-colors"
                  >
                    + "{prompt.slice(0, 24)}..."
                  </button>
                ))}
              </div>

              <textarea
                rows="3"
                maxLength={300}
                placeholder={`Tell the community what made working/learning with ${partnerName} great...`}
                value={testimonialText}
                onChange={(e) => setTestimonialText(e.target.value)}
                className="w-full bg-slate-50 p-3 text-xs font-body border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-label font-semibold text-slate-500 hover:text-slate-800"
              >
                ◀ Back to Private Audit
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSubmitBoth(false)}
                  className="px-3.5 py-2 text-xs font-label font-bold text-slate-600 hover:bg-gray-100 rounded-xl"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitBoth(true)}
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-label text-xs font-bold flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{loading ? 'Posting...' : 'Post Public Endorsement ⭐'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
