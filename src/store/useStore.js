import { create } from 'zustand';
import { api } from '../services/api';
import { logoutUser } from '../services/firebase';

export const useStore = create((set, get) => ({
  theme: localStorage.getItem('barterly_theme') || 'light',
  token: localStorage.getItem('barterly_token') || null,
  userEmail: localStorage.getItem('barterly_user_email') || null,
  userProfile: null,
  notifications: [],
  activeTab: 'browse',
  matches: [],
  chainMatches: [],
  trades: [],
  sessions: [],
  browseUsers: [],
  activeChatTrade: null,
  activeReviewTrade: null,
  loading: false,
  error: null,

  addNotification: (notif) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 4);
    const newNotif = { id, timestamp: Date.now(), ...notif };
    set(state => ({ notifications: [newNotif, ...state.notifications].slice(0, 10) }));
  },

  removeNotification: (id) => set(state => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),

  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('barterly_theme', nextTheme);
    set({ theme: nextTheme });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  setAuthToken: (token, userEmail) => {
    localStorage.setItem('barterly_token', token);
    if (userEmail) localStorage.setItem('barterly_user_email', userEmail);
    set({ token, userEmail });
  },

  logout: () => {
    logoutUser().catch(err => console.warn('Firebase logout warning:', err));
    localStorage.removeItem('barterly_token');
    localStorage.removeItem('barterly_user_email');
    set({
      token: null,
      userEmail: null,
      userProfile: null,
      matches: [],
      chainMatches: [],
      trades: [],
      sessions: [],
      activeChatTrade: null,
      activeReviewTrade: null
    });
  },

  fetchCurrentUser: async () => {
    if (!get().token) return;
    set({ loading: true, error: null });
    try {
      const data = await api.getMe();
      set({ userProfile: data, loading: false });
    } catch (err) {
      console.warn('Failed to fetch user:', err.message);
      set({ loading: false, error: err.message });
    }
  },

  syncUserProfile: async (profileData) => {
    set({ loading: true, error: null });
    try {
      const res = await api.syncAuth(profileData);
      set({ userProfile: res.user, loading: false });
      await get().fetchMatches();
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  updateProfile: async (updatedData) => {
    set({ loading: true, error: null });
    try {
      const res = await api.updateProfile(updatedData);
      set({ userProfile: res.user, loading: false });
      await get().fetchMatches();
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  fetchBrowseUsers: async (params = {}) => {
    set({ loading: true });
    try {
      const res = await api.getBrowse(params);
      set({ browseUsers: res.users, loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
    }
  },

  fetchMatches: async () => {
    if (!get().token) return;
    try {
      const res = await api.getMatches();
      set({
        matches: res.matches || [],
        chainMatches: res.chainMatches || []
      });
    } catch (err) {
      console.warn('Matches fetch error:', err.message);
    }
  },

  fetchTrades: async () => {
    if (!get().token) return;
    try {
      const res = await api.getTrades();
      set({ trades: res.trades || [] });
    } catch (err) {
      console.warn('Trades fetch error:', err.message);
    }
  },

  fetchSessions: async () => {
    if (!get().token) return;
    try {
      const res = await api.getSessions();
      set({ sessions: res.sessions || [] });
    } catch (err) {
      console.warn('Sessions fetch error:', err.message);
    }
  },

  proposeTrade: async (targetUserId, offeredByMe, requestedFromTarget, scheduledAt, recurring = false) => {
    set({ loading: true, error: null });
    try {
      const res = await api.proposeTrade({
        targetUserId,
        offeredByMe,
        requestedFromTarget,
        scheduledAt,
        recurring
      });
      await get().fetchTrades();
      await get().fetchSessions();
      set({ loading: false, activeTab: 'trades' });
      get().addNotification({
        type: 'trade',
        title: 'Trade Proposal Sent! 🚀',
        body: `You proposed trading ${offeredByMe} for ${requestedFromTarget}.`,
        trade: res.trade
      });
      return res.trade;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  updateTradeStatus: async (tradeId, status) => {
    set({ loading: true });
    try {
      const res = await api.updateTradeStatus(tradeId, status);
      await get().fetchTrades();
      await get().fetchSessions();
      await get().fetchCurrentUser();
      set({ loading: false });
      get().addNotification({
        type: status === 'completed' ? 'success' : 'trade',
        title: `Trade ${status.toUpperCase()}!`,
        body: `Trade status updated to ${status}.`,
        trade: res.trade
      });
      if (status === 'completed') {
        const trade = get().trades.find(t => t._id === tradeId) || res.trade;
        set({ activeReviewTrade: trade });
      }
      return res.trade;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  updateSessionStatus: async (sessionId, status) => {
    set({ loading: true });
    try {
      const res = await api.updateSessionStatus(sessionId, status);
      await get().fetchSessions();
      await get().fetchCurrentUser();
      set({ loading: false });
      return res.session;
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  submitReview: async (reviewData) => {
    set({ loading: true });
    try {
      await api.submitReview(reviewData);
      set({ activeReviewTrade: null, loading: false });
      await get().fetchCurrentUser();
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  toggleReviewVisibility: async (reviewId, isPublic) => {
    try {
      await api.toggleReviewVisibility(reviewId, isPublic);
      await get().fetchCurrentUser();
    } catch (err) {
      console.warn('Failed to toggle review visibility:', err.message);
    }
  },

  blockUser: async (userId) => {
    set({ loading: true });
    try {
      await api.blockUser(userId);
      set({ loading: false });
      await get().fetchCurrentUser();
      await get().fetchBrowseUsers();
      await get().fetchMatches();
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  reportUser: async (userId, reason, description) => {
    set({ loading: true });
    try {
      await api.reportUser(userId, reason, description);
      set({ loading: false });
    } catch (err) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  openChat: (trade) => set({ activeChatTrade: trade }),
  closeChat: () => set({ activeChatTrade: null }),
  closeReviewModal: () => set({ activeReviewTrade: null })
}));
