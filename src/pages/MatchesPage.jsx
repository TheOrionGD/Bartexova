import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import MatchCard from '../components/MatchCard';
import { Sparkles, RefreshCw, Layers, ArrowRight, Repeat, Send, Check } from 'lucide-react';

export default function MatchesPage() {
  const { matches, chainMatches, fetchMatches, proposeTrade, loading } = useStore();
  const [proposingIndex, setProposingIndex] = useState(null);
  const [proposedCycles, setProposedCycles] = useState({});

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const handleProposeChain = async (cycle, idx) => {
    setProposingIndex(idx);
    try {
      // Initiate trade path: proposer offers skill to userB and requests B's skill to C.
      const targetUserId = cycle.legs[0].toUser._id;
      const offeredByMe = cycle.legs[0].skill.title;
      const requestedFromTarget = cycle.legs[1].skill.title;

      await proposeTrade(
        targetUserId,
        offeredByMe,
        requestedFromTarget,
        new Date(Date.now() + 86400000).toISOString(),
        false
      );

      setProposedCycles(prev => ({ ...prev, [idx]: true }));
      alert('Chain Trade proposal successfully sent to your direct partner!');
    } catch (err) {
      alert(err.message || 'Failed to propose trade chain');
    } finally {
      setProposingIndex(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-primary mb-1">
            <Sparkles className="w-5 h-5 fill-amber-400 text-amber-500" />
            <h1 className="font-headline font-extrabold text-xl text-on-surface tracking-tight">
              Two-Sided Suggested Matches
            </h1>
          </div>
          <p className="text-xs text-secondary font-body">
            Automated reciprocal matching: Members who offer exactly what you want and want what you offer.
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

      {/* Suggested Direct Reciprocal Matches */}
      <div className="space-y-4">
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

      {/* Suggested Multi-Party Chain Trades */}
      {chainMatches && chainMatches.length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center gap-2 border-b pb-2">
            <Repeat className="w-5 h-5 text-purple-700" />
            <h2 className="font-headline font-extrabold text-lg text-on-surface">
              Suggested Multi-Party Chain Trades
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {chainMatches.map((cycle, idx) => (
              <div key={idx} className="bg-white p-5 rounded-container border-2 border-purple-500 shadow-[4px_4px_0px_#7c3aed] space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="bg-purple-100 text-purple-900 border border-purple-300 font-label text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">
                    {cycle.cycleType.replace(/_/g, ' ')} ({cycle.matchPercentage}% Strength)
                  </span>
                  <span className="text-xs font-semibold text-secondary">
                    {cycle.legs.length} Members Loop
                  </span>
                </div>

                {/* Flowchart path of the legs */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-purple-50/50 p-4 rounded-card border border-purple-200">
                  {cycle.legs.map((leg, legIdx) => (
                    <React.Fragment key={legIdx}>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-on-surface">{leg.fromUser.name}</span>
                          <span className="text-secondary font-body">gives to</span>
                          <span className="font-bold text-on-surface">{leg.toUser.name}</span>
                        </div>
                        <div className="bg-white p-2 rounded border border-purple-200 text-center font-label text-xs font-bold text-purple-800">
                          {leg.skill.title}
                        </div>
                      </div>

                      {legIdx < cycle.legs.length - 1 && (
                        <div className="hidden md:flex items-center justify-center">
                          <ArrowRight className="w-5 h-5 text-purple-500 animate-pulse" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Proposal button */}
                <div className="flex justify-end pt-1">
                  {proposedCycles[idx] ? (
                    <button
                      disabled
                      className="px-6 py-2.5 bg-green-600 text-white font-label font-bold text-xs rounded border border-on-surface flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Loop Initiated!
                    </button>
                  ) : (
                    <button
                      onClick={() => handleProposeChain(cycle, idx)}
                      disabled={proposingIndex === idx}
                      className="btn-primary bg-purple-700 hover:bg-purple-800 px-6 py-2.5 text-xs font-label font-bold flex items-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      {proposingIndex === idx ? 'Initiating...' : 'Initiate Trade Chain'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
