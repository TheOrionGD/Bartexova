import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { MessageSquare, CheckCircle, XCircle, Clock, Check, Calendar, Repeat, AlertTriangle, Linkedin } from 'lucide-react';

export default function TradeCard({ trade }) {
  const { userProfile, updateTradeStatus, updateSessionStatus, openChat } = useStore();
  const [loading, setLoading] = useState(false);

  const isUserA = trade.isUserA || (userProfile && trade.userA === userProfile._id);
  const partnerDetails = isUserA ? trade.userBDetails : trade.userADetails;
  const partnerName = partnerDetails?.name || 'Trade Partner';

  const myOfferedSkill = isUserA ? trade.offeredByA : trade.offeredByB;
  const partnerOfferedSkill = isUserA ? trade.offeredByB : trade.offeredByA;

  const handleStatusChange = async (newStatus) => {
    setLoading(true);
    try {
      await updateTradeStatus(trade._id, newStatus);
    } catch (err) {
      alert(err.message || 'Failed to update trade status');
    } finally {
      setLoading(false);
    }
  };

  const handleSessionStatus = async (sessionId, newStatus) => {
    setLoading(true);
    try {
      await updateSessionStatus(sessionId, newStatus);
    } catch (err) {
      alert(err.message || 'Failed to update session status');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = () => {
    switch (trade.status) {
      case 'proposed':
        return (
          <span className="bg-amber-100 text-amber-900 border border-amber-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 glow-pulse-amber">
            <Clock className="w-3 h-3" /> PROPOSED
          </span>
        );
      case 'accepted':
        return (
          <span className="bg-blue-100 text-blue-900 border border-blue-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Check className="w-3 h-3" /> ACCEPTED
          </span>
        );
      case 'completed':
        return (
          <span className="bg-green-100 text-green-900 border border-green-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 glow-pulse-green">
            <CheckCircle className="w-3 h-3" /> COMPLETED
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-red-100 text-red-900 border border-red-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <XCircle className="w-3 h-3" /> CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="card-level-1 p-5 rounded-container bg-white relative space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
        <div>
          <span className="font-label text-[10px] text-secondary uppercase font-bold tracking-wider">Trade Partner</span>
          <h4 className="font-headline font-bold text-base text-on-surface flex items-center gap-2">
            {partnerName}
            {trade.recurring && (
              <span className="bg-purple-100 text-purple-900 border border-purple-300 font-label text-[10px] font-bold px-2 py-0.2 rounded-full flex items-center gap-0.5">
                <Repeat className="w-3 h-3" /> Recurring Trade
              </span>
            )}
          </h4>
        </div>
        <div>{getStatusBadge()}</div>
      </div>

      {/* Scheduled Time Banner */}
      {trade.scheduledAt && (
        <div className="bg-blue-50 p-2.5 rounded-card border border-tertiary/20 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-label font-bold text-tertiary">
            <Calendar className="w-4 h-4" />
            <span>Scheduled Date:</span>
            <span className="text-on-surface font-body">
              {new Date(trade.scheduledAt).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
        </div>
      )}

      {/* Trade Details */}
      <div className="bg-surface-container-low p-3 rounded-card border border-gray-200 grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-primary block">You Offer</span>
          <p className="font-bold text-on-surface text-sm mt-0.5">{myOfferedSkill}</p>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-tertiary block">Partner Offers</span>
          <p className="font-bold text-on-surface text-sm mt-0.5">{partnerOfferedSkill}</p>
        </div>
      </div>

      {/* Recurring Sessions List (if present) */}
      {trade.sessions && trade.sessions.length > 0 && (
        <div className="bg-purple-50/50 p-3 rounded-card border border-purple-200 space-y-2">
          <span className="font-label text-[10px] uppercase font-bold text-purple-900 block">
            Recurring Sessions ({trade.sessions.length})
          </span>
          <div className="space-y-1.5">
            {trade.sessions.map((s, i) => (
              <div key={s._id || i} className="bg-white p-2 rounded border border-gray-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-on-surface">Session #{i+1}: </span>
                  <span className="text-secondary font-body">
                    {new Date(s.sessionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-label text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-gray-100 border border-gray-300">
                    {s.status}
                  </span>
                  {s.status === 'scheduled' && (
                    <button
                      onClick={() => handleSessionStatus(s._id, isUserA ? 'no_show_b' : 'no_show_a')}
                      disabled={loading}
                      title="Report No-Show"
                      className="text-red-700 bg-red-50 hover:bg-red-100 px-1.5 py-0.5 rounded border border-red-300 text-[10px] font-label font-bold"
                    >
                      No-Show
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls & Chat */}
      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap pt-1">
        <button
          onClick={() => openChat(trade)}
          className="btn-secondary flex-1 py-2 px-3 text-xs font-label font-bold flex items-center justify-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Open Chat
        </button>

        {partnerDetails?.linkedInId && (
          <a
            href={partnerDetails.linkedInId.startsWith('http') ? partnerDetails.linkedInId : `https://www.linkedin.com/in/${partnerDetails.linkedInId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#0a66c2] hover:bg-[#084e96] text-white py-2 px-3 text-xs font-label font-bold rounded-btn flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Linkedin className="w-3.5 h-3.5 fill-current" />
            LinkedIn Profile
          </a>
        )}

        {trade.status === 'proposed' && (
          <>
            {!isUserA ? (
              <button
                onClick={() => handleStatusChange('accepted')}
                disabled={loading}
                className="btn-primary flex-1 py-2 px-3 text-xs font-label font-bold flex items-center justify-center gap-1"
              >
                Accept Trade
              </button>
            ) : (
              <span className="text-xs text-secondary italic font-body self-center px-2">
                Waiting for partner response
              </span>
            )}
            <button
              onClick={() => handleStatusChange('cancelled')}
              disabled={loading}
              className="py-2 px-3 text-xs font-label font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-btn border border-red-300"
            >
              Cancel
            </button>
          </>
        )}

        {trade.status === 'accepted' && (
          <>
            <button
              onClick={() => handleStatusChange('completed')}
              disabled={loading}
              className="btn-primary bg-green-700 hover:bg-green-800 flex-1 py-2 px-3 text-xs font-label font-bold flex items-center justify-center gap-1"
            >
              Mark Completed
            </button>
            <button
              onClick={() => handleStatusChange('cancelled')}
              disabled={loading}
              className="py-2 px-3 text-xs font-label font-bold text-gray-700 hover:bg-gray-100 rounded-btn border border-gray-300"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
