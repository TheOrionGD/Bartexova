import React, { useEffect, useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import { joinTradeRoom, sendChatMessage, subscribeToMessages } from '../services/socket';
import { X, Send, Repeat, MessageCircle } from 'lucide-react';

export default function ChatModal() {
  const { activeChatTrade, closeChat, userProfile, trades } = useStore();
  const [messages, setMessages] = useState([]);
  const [dismissedSuggestion, setDismissedSuggestion] = useState(false);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  const isUserA = activeChatTrade ? (activeChatTrade.isUserA || activeChatTrade.userA === userProfile?._id) : false;
  const partnerDetails = activeChatTrade ? (isUserA ? activeChatTrade.userBDetails : activeChatTrade.userADetails) : null;
  const partnerName = partnerDetails?.name || 'Trade Partner';
  const partnerId = activeChatTrade ? (isUserA ? activeChatTrade.userB : activeChatTrade.userA) : null;

  const hasPriorCompletedTrade = trades && userProfile && partnerId && trades.some(t =>
    t.status === 'completed' &&
    ((t.userA === userProfile._id && t.userB === partnerId) ||
     (t.userA === partnerId && t.userB === userProfile._id))
  );

  const showSuggestion = !hasPriorCompletedTrade && !dismissedSuggestion;

  useEffect(() => {
    if (!activeChatTrade || !userProfile) return;

    const tradeId = activeChatTrade._id;
    const userId = userProfile._id;

    // Join Socket.IO Room
    joinTradeRoom(tradeId, userId);

    // Fetch message history
    api.getMessages(tradeId)
      .then(res => setMessages(res.messages || []))
      .catch(err => console.warn('Failed to load chat history:', err));

    // Subscribe to new real-time socket messages
    const unsubscribe = subscribeToMessages((newMessage) => {
      if (newMessage.tradeId === tradeId) {
        setMessages(prev => [...prev, newMessage]);
      }
    });

    return () => unsubscribe();
  }, [activeChatTrade, userProfile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!activeChatTrade || !userProfile) return null;

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    sendChatMessage(
      activeChatTrade._id,
      inputText,
      userProfile._id,
      userProfile.name
    );
    setInputText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] flex flex-col h-[560px] max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-on-surface text-white p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold font-headline text-sm border border-white">
              {partnerName[0]}
            </div>
            <div>
              <h3 className="font-headline font-bold text-sm leading-tight text-white">{partnerName}</h3>
              <p className="text-[11px] font-label text-gray-300 flex items-center gap-1">
                <Repeat className="w-3 h-3 text-amber-400" />
                {isUserA ? activeChatTrade.offeredByA : activeChatTrade.offeredByB} ↔ {isUserA ? activeChatTrade.offeredByB : activeChatTrade.offeredByA}
              </p>
            </div>
          </div>
          <button
            onClick={closeChat}
            className="p-1 rounded-btn hover:bg-white/20 text-gray-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showSuggestion && (
          <div className="bg-amber-50 p-3 border-b border-amber-200 text-amber-900 text-xs flex items-start gap-2">
            <span className="text-sm">🛡️</span>
            <div className="flex-1">
              <p className="font-semibold">Safety Suggestion</p>
              <p className="text-[11px] mt-0.5 font-body">
                This is your first trade with {partnerName}. For safety, we recommend meeting in a public spot like a local cafe, library, or community center.
              </p>
            </div>
            <button
              onClick={() => setDismissedSuggestion(true)}
              className="text-amber-700 hover:text-amber-900 font-bold px-1"
            >
              ✕
            </button>
          </div>
        )}

        {/* Message Feed */}
        <div className="flex-1 p-4 overflow-y-auto bg-surface-container-low space-y-3">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 text-secondary">
              <MessageCircle className="w-10 h-10 text-outline mb-2 opacity-50" />
              <p className="font-headline font-semibold text-sm">No messages yet</p>
              <p className="text-xs">Say hello and coordinate your skill trade details!</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMine = msg.senderId === userProfile._id.toString();
              return (
                <div
                  key={msg._id || index}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <span className="font-label text-[10px] text-secondary mb-0.5 px-1">
                    {isMine ? 'You' : msg.senderName}
                  </span>
                  <div
                    className={`max-w-[80%] p-3 rounded-card text-xs font-body leading-relaxed border ${
                      isMine
                        ? 'bg-primary text-white border-on-surface rounded-br-none shadow-[2px_2px_0px_#1b1b1b]'
                        : 'bg-white text-on-surface border-on-surface rounded-bl-none shadow-[2px_2px_0px_#eeeeee]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <form onSubmit={handleSend} className="p-3 bg-white border-t border-on-surface/20 flex gap-2">
          <input
            type="text"
            placeholder="Type your message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 bg-surface-container-low px-3 py-2 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="btn-primary px-4 py-2 text-xs font-label font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
