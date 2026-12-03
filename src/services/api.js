const API_BASE = import.meta.env?.VITE_API_BASE || 'http://localhost:4000/api';

async function request(endpoint, options = {}, retries = 2) {
  const token = localStorage.getItem('bartexova_token');
  const userEmail = localStorage.getItem('bartexova_user_email');

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (userEmail) {
    headers['x-user-email'] = userEmail;
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.message || 'API Request Failed');
    }
    return data;
  } catch (err) {
    // If network error (e.g. Render spin-up delay or transient mobile network reconnect), retry
    if (retries > 0 && (err.name === 'TypeError' || err.message?.includes('fetch') || err.message?.includes('NetworkError'))) {
      console.warn(`[Bartexova API] Request to ${endpoint} failed (${err.message}). Retrying... (${retries} retries left)`);
      await new Promise(res => setTimeout(res, 2500));
      return request(endpoint, options, retries - 1);
    }
    throw err;
  }
}

export const api = {
  healthCheck: () => request('/health'),
  getFirebaseConfig: () => request('/config/firebase'),
  syncAuth: (userData) => request('/auth/sync', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => request('/users/me'),
  updateProfile: (profileData) => request('/users/profile', { method: 'PUT', body: JSON.stringify(profileData) }),
  getBrowse: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/browse${query ? `?${query}` : ''}`);
  },
  getMatches: () => request('/matches'),
  proposeTrade: (tradeData) => request('/trades', { method: 'POST', body: JSON.stringify(tradeData) }),
  getTrades: () => request('/trades'),
  updateTradeStatus: (tradeId, status) => request(`/trades/${tradeId}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getSessions: () => request('/sessions'),
  updateSessionStatus: (sessionId, status) => request(`/sessions/${sessionId}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  disputeSession: (sessionId) => request(`/sessions/${sessionId}/dispute`, { method: 'POST' }),
  saveFcmToken: (fcmToken) => request('/users/fcm-token', { method: 'POST', body: JSON.stringify({ fcmToken }) }),
  submitReview: (reviewData) => request('/reviews', { method: 'POST', body: JSON.stringify(reviewData) }),
  getReviews: (userId) => request(`/reviews/${userId}`),
  toggleReviewVisibility: (reviewId, isPublic) => request(`/reviews/${reviewId}/visibility`, { method: 'PATCH', body: JSON.stringify({ isPublic }) }),
  getMessages: (tradeId) => request(`/messages/${tradeId}`),
  blockUser: (userId) => request(`/users/${userId}/block`, { method: 'POST' }),
  reportUser: (userId, reason, description) => request(`/users/${userId}/report`, { method: 'POST', body: JSON.stringify({ reason, description }) }),
  
  // Local Database Auth Fallbacks
  register: (email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  // Email OTP Auth & Verification
  sendEmailOtp: (email) => request('/auth/send-email-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyEmailOtp: (email, otp) => request('/auth/verify-email-otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  verifyProfileEmailOtp: (otp) => request('/users/verify-email', { method: 'POST', body: JSON.stringify({ otp }) }),
  
  // Safe Zones & AI Trade Agenda Helper
  getSafeZones: (neighborhood) => request(`/safe-zones/${encodeURIComponent(neighborhood)}`),
  getAiAgenda: (skillOffered, skillRequested) => request('/ai/suggest-agenda', { method: 'POST', body: JSON.stringify({ skillOffered, skillRequested }) }),

  // 3 Pathways: Online Platforms Hub & AI Storytelling Tutor
  getPlatformCourses: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/learn/platforms${query ? `?${query}` : ''}`);
  },
  bookmarkCourse: (courseId) => request('/learn/platforms/bookmark', { method: 'POST', body: JSON.stringify({ courseId }) }),
  getStoryModules: () => request('/learn/stories'),
  generateStoryChapter: (payload) => request('/learn/stories/generate', { method: 'POST', body: JSON.stringify(payload) })
};
