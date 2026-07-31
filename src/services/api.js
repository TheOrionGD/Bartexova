const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('barterly_token');
  const userEmail = localStorage.getItem('barterly_user_email');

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

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.message || 'API Request Failed');
  }
  return data;
}

export const api = {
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
  getMessages: (tradeId) => request(`/messages/${tradeId}`)
};
