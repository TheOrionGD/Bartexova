import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import TradeCard from '../components/TradeCard';
import { MessageSquare, Clock, CheckCircle, RefreshCw } from 'lucide-react';

export default function TradesPage() {
  const { trades, fetchTrades, loading } = useStore();
  const [filter, setFilter] = useState('active'); // 'active' | 'completed' | 'all'

  useEffect(() => {
    fetchTrades();
  }, []);

  const filteredTrades = trades.filter(t => {
    if (filter === 'active') return t.status === 'proposed' || t.status === 'accepted';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] mb-6 flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-headline font-extrabold text-xl text-on-surface tracking-tight mb-1">
            Your Swapping Trades Pipeline
          </h1>
          <p className="text-xs text-secondary font-body">
            Manage incoming proposals, active trades, and complete skill exchanges.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-surface-container-low p-1 rounded-btn border border-gray-300 text-xs font-label">
            <button
              onClick={() => setFilter('active')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                filter === 'active' ? 'bg-primary text-white' : 'text-secondary hover:text-on-surface'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                filter === 'completed' ? 'bg-primary text-white' : 'text-secondary hover:text-on-surface'
              }`}
            >
              Completed
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                filter === 'all' ? 'bg-primary text-white' : 'text-secondary hover:text-on-surface'
              }`}
            >
              All
            </button>
          </div>

          <button
            onClick={fetchTrades}
            disabled={loading}
            className="btn-secondary p-2 text-xs rounded-btn"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Trades Grid */}
      {filteredTrades.length === 0 ? (
        <div className="bg-white p-10 rounded-container border-2 border-gray-200 text-center">
          <MessageSquare className="w-10 h-10 text-outline mx-auto mb-2 opacity-50" />
          <h3 className="font-headline font-bold text-base text-on-surface">No Trades Found</h3>
          <p className="text-xs text-secondary mt-1">
            Propose a trade from the Browse marketplace or Matches tab to start swapping!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTrades.map(trade => (
            <TradeCard key={trade._id} trade={trade} />
          ))}
        </div>
      )}
    </div>
  );
}
