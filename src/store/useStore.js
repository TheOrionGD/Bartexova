import { create } from 'zustand';
import { api } from '../services/api';
import { logoutUser } from '../services/firebase';

export const useStore = create((set, get) => ({
  theme: 'dark',
  token: localStorage.getItem('bartexova_token') || null,
  userEmail: localStorage.getItem('bartexova_user_email') || null,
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
  rewardConfig: null,
  triggerReward: (config) => set({ rewardConfig: config }),
  closeReward: () => set({ rewardConfig: null }),

  addNotification: (notif) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 4);
    const newNotif = { id, timestamp: Date.now(), ...notif };
    set(state => ({ notifications: [newNotif, ...state.notifications].slice(0, 10) }));
  },

  removeNotification: (id) => set(state => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),

  toggleTheme: () => {}, // Theme is permanently dark

  setActiveTab: (tab) => set({ activeTab: tab }),

  setAuthToken: (token, userEmail) => {
    localStorage.setItem('bartexova_token', token);
    if (userEmail) localStorage.setItem('bartexova_user_email', userEmail);
    set({ token, userEmail });
  },

  logout: () => {
    logoutUser().catch(err => console.warn('Firebase logout warning:', err));
    localStorage.removeItem('bartexova_token');
    localStorage.removeItem('bartexova_user_email');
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
      return true;
    } catch (err) {
      set({ loading: false, error: err.message });
      return false;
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
      // Silently ignore if profile not found during init
    }
  },

  fetchTrades: async () => {
    if (!get().token) return;
    try {
      const res = await api.getTrades();
      set({ trades: res.trades || [] });
    } catch (err) {
      // Silently ignore
    }
  },

  fetchSessions: async () => {
    if (!get().token) return;
    try {
      const res = await api.getSessions();
      set({ sessions: res.sessions || [] });
    } catch (err) {
      // Silently ignore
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
      get().triggerReward({ title: 'Trade Completed! 🎉', subtitle: 'Review successfully posted', type: 'trade' });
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
  closeReviewModal: () => set({ activeReviewTrade: null }),

  // ==========================================
  // 3 PATHWAYS STATE & ACTIONS
  // ==========================================
  activePathway: 'trade', // 'trade' | 'platforms' | 'aistory'
  platformCourses: [],
  platformCategories: [],
  platformProviders: [],
  storyModules: [],
  storyProgress: { xp: 0, completedModuleIds: [], badgesEarned: [] },

  setActivePathway: (pathway) => set({ activePathway: pathway }),

  fetchPlatformCourses: async (params = {}) => {
    set({ loading: true });
    try {
      const res = await api.getPlatformCourses(params);
      set({
        platformCourses: res.courses || [],
        platformCategories: res.categories || [],
        platformProviders: res.platforms || [],
        loading: false
      });
    } catch (err) {
      console.warn('Failed to fetch platform courses:', err.message);
      set({ loading: false, error: err.message });
    }
  },

  toggleBookmarkCourse: async (courseId) => {
    try {
      const res = await api.bookmarkCourse(courseId);
      set(state => {
        const userProfile = state.userProfile ? { ...state.userProfile, savedCourses: res.savedCourses } : null;
        return { userProfile };
      });
      get().addNotification({
        type: 'success',
        title: res.isBookmarked ? 'Course Bookmarked! 📚' : 'Bookmark Removed',
        body: res.isBookmarked ? 'Saved to your learning track profile.' : 'Removed from your saved courses.'
      });
      if (res.isBookmarked) {
        get().triggerReward({ title: 'Course Saved! 📚', subtitle: 'Added to your learning track', type: 'learn' });
      }
    } catch (err) {
      console.warn('Bookmark error:', err.message);
    }
  },

  fetchStoryModules: async () => {
    if (!get().token) return;
    try {
      const res = await api.getStoryModules();
      set({
        storyModules: res.modules || [],
        storyProgress: res.userProgress || { xp: 0, completedModuleIds: [], badgesEarned: [] }
      });
    } catch (err) {
      console.warn('Story modules fetch error:', err.message);
    }
  },

  interactStory: async (payload) => {
    set({ loading: true });
    try {
      const res = await api.generateStoryChapter(payload);
      set(state => ({
        storyProgress: res.userProgress || state.storyProgress,
        loading: false
      }));

      if (res.newBadge) {
        get().addNotification({
          type: 'success',
          title: 'New Story Badge Earned! 🏆',
          body: `Congratulations! You unlocked: ${res.newBadge}`
        });
        get().triggerReward({ title: 'Badge Unlocked! 🏆', subtitle: res.newBadge, type: 'badge' });
      }

      return res;
    } catch (err) {
      set({ loading: false, error: err.message });
      throw err;
    }
  }
}));
