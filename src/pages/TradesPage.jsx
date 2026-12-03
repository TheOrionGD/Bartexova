import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import TradeCard from '../components/TradeCard';
import CalendarView from '../components/CalendarView';
import { MessageSquare, Calendar, RefreshCw, Layers } from 'lucide-react';

export default function TradesPage() {
  const { trades, fetchTrades, fetchSessions, loading } = useStore();
  const [viewMode, setViewMode] = useState('pipeline'); // 'pipeline' | 'calendar'
  const [filter, setFilter] = useState('active'); // 'active' | 'completed' | 'all'

  useEffect(() => {
    fetchTrades();
    fetchSessions();
  }, [fetchTrades, fetchSessions]);

  const filteredTrades = trades.filter(t => {
    if (filter === 'active') return t.status === 'proposed' || t.status === 'accepted';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      {/* View Switcher & Header */}
      <div className="bg-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-headline font-extrabold text-xl text-on-surface tracking-tight mb-1">
            Trades & Calendar Schedule
          </h1>
          <p className="text-xs text-secondary font-body">
            Manage incoming proposals, active trades, recurring sessions, and calendar schedules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Main View Switcher */}
          <div className="flex bg-surface-container font-label text-xs font-bold p-1 rounded-btn border border-on-surface">
            <button
              onClick={() => setViewMode('pipeline')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded transition-all ${
                viewMode === 'pipeline'
                  ? 'bg-on-surface text-white shadow-[1px_1px_0px_#b60100]'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Trades Pipeline
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded transition-all ${
                viewMode === 'calendar'
                  ? 'bg-primary text-white shadow-[1px_1px_0px_#1b1b1b]'
                  : 'text-secondary hover:text-on-surface'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-300" /> Calendar View
            </button>
          </div>

          <button
            onClick={() => { fetchTrades(); fetchSessions(); }}
            disabled={loading}
            className="btn-secondary p-2 text-xs rounded-btn"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <CalendarView />
      ) : (
        <div className="space-y-4">
          {/* Filter Sub-bar */}
          <div className="flex justify-end">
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
          </div>

          {/* Trades Grid */}
          {filteredTrades.length === 0 ? (
            <div className="bg-white p-10 rounded-container border-2 border-gray-200 text-center">
              <MessageSquare className="w-10 h-10 text-outline mx-auto mb-2 opacity-50" />
              <h3 className="font-headline font-bold text-base text-on-surface">No Trades Found</h3>
              <p className="text-xs text-secondary mt-1">
                Propose a trade from the Browse marketplace or Matches tab to start trading!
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
      )}
    </div>
  );
}
