import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Calendar as CalendarIcon, Clock, CheckCircle, AlertTriangle, XCircle, Repeat } from 'lucide-react';

export default function CalendarView() {
  const { sessions, updateSessionStatus, userProfile } = useStore();
  const [updatingId, setUpdatingId] = useState(null);

  const handleStatus = async (sessionId, status) => {
    setUpdatingId(sessionId);
    try {
      await updateSessionStatus(sessionId, status);
    } catch (err) {
      alert(err.message || 'Failed to update session status');
    } finally {
      setUpdatingId(null);
    }
  };

  const sortedSessions = [...sessions].sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));

  const getStatusBadge = (status) => {
    switch (status) {
      case 'scheduled':
        return (
          <span className="bg-blue-100 text-blue-900 border border-blue-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <Clock className="w-3 h-3" /> SCHEDULED
          </span>
        );
      case 'completed':
        return (
          <span className="bg-green-100 text-green-900 border border-green-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <CheckCircle className="w-3 h-3 text-green-700" /> COMPLETED
          </span>
        );
      case 'no_show_a':
      case 'no_show_b':
        return (
          <span className="bg-red-100 text-red-900 border border-red-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-600" /> NO-SHOW
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-gray-100 text-gray-700 border border-gray-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <XCircle className="w-3 h-3" /> CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Calendar View Header */}
      <div className="bg-white p-4 rounded-container border-2 border-on-surface flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-primary" />
          <div>
            <h3 className="font-headline font-bold text-base text-on-surface">Scheduled Trade Calendar & Sessions</h3>
            <p className="text-xs text-secondary font-body">
              Track session dates, weekly recurring trades, and report session attendance.
            </p>
          </div>
        </div>
        <span className="bg-surface-container-low font-label font-bold text-xs px-3 py-1 rounded border border-gray-300">
          {sortedSessions.length} Total Sessions
        </span>
      </div>

      {/* Agenda Session List */}
      {sortedSessions.length === 0 ? (
        <div className="bg-white p-8 rounded-container border-2 border-gray-200 text-center">
          <CalendarIcon className="w-8 h-8 text-outline mx-auto mb-2 opacity-50" />
          <p className="font-headline font-bold text-sm text-on-surface">No Scheduled Sessions Found</p>
          <p className="text-xs text-secondary mt-1">Propose a trade with a scheduled date/time to populate your calendar!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedSessions.map((session) => {
            const isUserA = session.trade?.userA === userProfile?._id;
            const partnerName = isUserA ? session.trade?.userBDetails?.name : session.trade?.userADetails?.name;
            const dateStr = new Date(session.sessionDate).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div key={session._id} className="bg-white p-4 rounded-card border border-on-surface shadow-[2px_2px_0px_#1b1b1b] flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-start gap-3">
                  <div className="bg-surface-container-low p-2.5 rounded-btn border border-gray-300 text-center min-w-[70px]">
                    <span className="block font-label text-[10px] uppercase font-bold text-primary">Session</span>
                    <span className="font-headline font-extrabold text-xs text-on-surface">
                      {new Date(session.sessionDate).getDate()} {new Date(session.sessionDate).toLocaleString('default', { month: 'short' })}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-headline font-bold text-sm text-on-surface">Trade with {partnerName || 'Partner'}</h4>
                      {getStatusBadge(session.status)}
                    </div>
                    <p className="text-xs font-body text-secondary mt-0.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary" /> {dateStr}
                    </p>
                    {session.trade?.offeredByA && (
                      <p className="text-xs font-label text-tertiary mt-1 flex items-center gap-1">
                        <Repeat className="w-3 h-3" /> {session.trade.offeredByA} ↔ {session.trade.offeredByB}
                      </p>
                    )}
                  </div>
                </div>

                {/* Session Action Buttons */}
                {session.status === 'scheduled' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStatus(session._id, 'completed')}
                      disabled={updatingId === session._id}
                      className="btn-primary bg-green-700 hover:bg-green-800 px-3 py-1.5 text-xs font-label font-bold flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Complete
                    </button>
                    <button
                      onClick={() => handleStatus(session._id, isUserA ? 'no_show_b' : 'no_show_a')}
                      disabled={updatingId === session._id}
                      className="px-3 py-1.5 text-xs font-label font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-btn border border-red-300 flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> No-Show
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
