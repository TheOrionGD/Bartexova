import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Star, X, CheckCircle } from 'lucide-react';

export default function ReviewModal() {
  const { activeReviewTrade, closeReviewModal, submitReview, userProfile } = useStore();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  if (!activeReviewTrade || !userProfile) return null;

  const isUserA = activeReviewTrade.isUserA || activeReviewTrade.userA === userProfile._id;
  const revieweeId = isUserA ? activeReviewTrade.userB : activeReviewTrade.userA;
  const partnerName = (isUserA ? activeReviewTrade.userBDetails?.name : activeReviewTrade.userADetails?.name) || 'Trade Partner';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitReview({
        tradeId: activeReviewTrade._id,
        revieweeId,
        rating,
        comment
      });
      closeReviewModal();
      alert('Thank you! Review submitted successfully.');
    } catch (err) {
      alert(err.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] p-5 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="w-5 h-5 fill-green-100" />
            <h3 className="font-headline font-bold text-base text-on-surface">Trade Completed!</h3>
          </div>
          <button onClick={closeReviewModal} className="text-secondary hover:text-on-surface">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-secondary mb-4">
          How was your skill swapping experience with <strong className="text-on-surface">{partnerName}</strong>?
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Star Rating selector */}
          <div className="flex flex-col items-center justify-center bg-surface-container-low p-4 rounded-card border border-gray-200">
            <span className="font-label text-xs uppercase font-bold text-secondary mb-2">Rating</span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 hover:scale-110 transition-transform focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      (hoverRating || rating) >= star
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="font-label text-xs font-bold text-on-surface mt-2">
              {rating === 5 ? '🌟 Outstanding Trade!' : `${rating} / 5 Stars`}
            </span>
          </div>

          {/* Comment */}
          <div>
            <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1">
              Feedback Comment (Optional)
            </label>
            <textarea
              rows="3"
              placeholder="Punctual, friendly, great teaching skills..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded-btn focus:outline-none focus:border-primary"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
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
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
