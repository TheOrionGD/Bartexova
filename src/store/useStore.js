import { create } from 'zustand';
import { api } from '../services/api';

export const useStore = create((set, get) => ({
  token: localStorage.getItem('barterly_token') || null,
  userEmail: localStorage.getItem('barterly_user_email') || null,
  userProfile: null,
  activeTab: 'browse',
  matches: [],
  trades: [],
  browseUsers: [],
  activeChatTrade: null,
  activeReviewTrade: null,
  loading: false,
  error: null,

  setActiveTab: (tab) => set({ activeTab: tab }),

  setAuthToken: (token, userEmail) => {
    localStorage.setItem('barterly_token', token);
    if (userEmail) localStorage.setItem('barterly_user_email', userEmail);
    set({ token, userEmail });
  },

  logout: () => {
    localStorage.removeItem('barterly_token');
    localStorage.removeItem('barterly_user_email');
    set({
      token: null,
      userEmail: null,
      userProfile: null,
      matches: [],
      trades: [],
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
      set({ matches: res.matches || [] });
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

  proposeTrade: async (targetUserId, offeredByMe, requestedFromTarget) => {
    set({ loading: true, error: null });
    try {
      const res = await api.proposeTrade({ targetUserId, offeredByMe, requestedFromTarget });
      await get().fetchTrades();
      set({ loading: false, activeTab: 'trades' });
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
      set({ loading: false });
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

  openChat: (trade) => set({ activeChatTrade: trade }),
  closeChat: () => set({ activeChatTrade: null }),
  closeReviewModal: () => set({ activeReviewTrade: null })
}));
