import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { MessageSquare, CheckCircle, XCircle, Clock, Check } from 'lucide-react';

export default function TradeCard({ trade }) {
  const { userProfile, updateTradeStatus, openChat } = useStore();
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

  const getStatusBadge = () => {
    switch (trade.status) {
      case 'proposed':
        return (
          <span className="bg-amber-100 text-amber-900 border border-amber-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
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
          <span className="bg-green-100 text-green-900 border border-green-400 font-label text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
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
    <div className="card-level-1 p-5 rounded-container bg-white relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 border-b border-gray-100 pb-2.5">
        <div>
          <span className="font-label text-[10px] text-secondary uppercase font-bold tracking-wider">Trade Partner</span>
          <h4 className="font-headline font-bold text-base text-on-surface">{partnerName}</h4>
        </div>
        <div>{getStatusBadge()}</div>
      </div>

      {/* Trade Details */}
      <div className="bg-surface-container-low p-3 rounded-card border border-gray-200 mb-4 grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-primary block">You Offer</span>
          <p className="font-bold text-on-surface text-sm mt-0.5">{myOfferedSkill}</p>
        </div>
        <div>
          <span className="font-label text-[10px] uppercase font-bold text-tertiary block">Partner Offers</span>
          <p className="font-bold text-on-surface text-sm mt-0.5">{partnerOfferedSkill}</p>
        </div>
      </div>

      {/* Controls & Chat */}
      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
        <button
          onClick={() => openChat(trade)}
          className="btn-secondary flex-1 py-2 px-3 text-xs font-label font-bold flex items-center justify-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Open Chat
        </button>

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
