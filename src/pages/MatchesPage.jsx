import React, { useEffect } from 'react';
import { useStore } from '../store/useStore';
import MatchCard from '../components/MatchCard';
import { Sparkles, RefreshCw, Layers } from 'lucide-react';

export default function MatchesPage() {
  const { matches, fetchMatches, loading } = useStore();

  useEffect(() => {
    fetchMatches();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] mb-6 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-primary mb-1">
            <Sparkles className="w-5 h-5 fill-amber-400 text-amber-500" />
            <h1 className="font-headline font-extrabold text-xl text-on-surface tracking-tight">
              Two-Sided Suggested Matches
            </h1>
          </div>
          <p className="text-xs text-secondary font-body">
            Automated reciprocal matching: Swappers who offer exactly what you want and want what you offer.
          </p>
        </div>

        <button
          onClick={fetchMatches}
          disabled={loading}
          className="btn-secondary px-3 py-1.5 text-xs font-label font-bold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Matches Grid */}
      {matches.length === 0 ? (
        <div className="bg-white p-10 rounded-container border-2 border-gray-200 text-center">
          <Layers className="w-10 h-10 text-outline mx-auto mb-2 opacity-50" />
          <h3 className="font-headline font-bold text-base text-on-surface">No Reciprocal Matches Found Yet</h3>
          <p className="text-xs text-secondary max-w-md mx-auto mt-1">
            Add more skills to your "Offered" and "Wanted" lists in your Profile to unlock more reciprocal match opportunities!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map((match, idx) => (
            <MatchCard key={idx} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
