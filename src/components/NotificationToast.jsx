import React, { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { Bell, MessageSquare, Repeat, Sparkles, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { triggerHapticNotification } from '../services/nativeUX';

export default function NotificationToast() {
  const { notifications, removeNotification, setActiveTab, openChat } = useStore();

  useEffect(() => {
    if (notifications.length > 0) {
      const firstNotif = notifications[0];
      triggerHapticNotification(firstNotif.type === 'error' ? 'error' : 'success');

      const timer = setTimeout(() => {
        removeNotification(firstNotif.id);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notifications, removeNotification]);

  if (!notifications || notifications.length === 0) return null;

  const current = notifications[0];

  const getIcon = () => {
    switch (current.type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-blue-500" />;
      case 'trade':
        return <Repeat className="w-4 h-4 text-primary" />;
      case 'match':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      default:
        return <Bell className="w-4 h-4 text-primary" />;
    }
  };

  const handleAction = () => {
    if (current.trade) {
      openChat(current.trade);
    } else if (current.type === 'trade') {
      setActiveTab('trades');
    } else if (current.type === 'match') {
      setActiveTab('matches');
    }
    removeNotification(current.id);
  };

  return (
    <div className="fixed top-16 right-4 z-[9999] max-w-sm w-full animate-bounce-in">
      <div className="bg-white dark:bg-[#424242] border-2 border-[#212121] dark:border-[#9e9e9e] p-4 rounded-xl shadow-[4px_4px_0px_#1b1b1b] dark:shadow-[4px_4px_0px_#9e9e9e] flex items-start gap-3 relative transition-all">
        <div className="p-2 bg-gray-100 dark:bg-[#616161] rounded-lg shrink-0 border border-gray-200 dark:border-gray-500">
          {getIcon()}
        </div>

        <div className="flex-1 pr-6">
          <h5 className="font-headline font-bold text-xs text-[#212121] dark:text-[#fafafa]">
            {current.title || 'App Notification'}
          </h5>
          <p className="text-xs text-gray-600 dark:text-gray-300 font-body mt-0.5 leading-snug">
            {current.body || current.message}
          </p>

          {(current.trade || current.type === 'trade' || current.type === 'match') && (
            <button
              onClick={handleAction}
              className="mt-2 text-[11px] font-label font-bold text-primary dark:text-rose-400 hover:underline flex items-center gap-1 uppercase tracking-wide"
            >
              <span>View Details ↗</span>
            </button>
          )}
        </div>

        <button
          onClick={() => removeNotification(current.id)}
          className="absolute top-2.5 right-2.5 p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
          title="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
