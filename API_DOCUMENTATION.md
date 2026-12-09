# API Documentation — Bartexova

- **Base URL:** `http://localhost:4000` (configurable via `PORT` on backend, `VITE_API_BASE` / `VITE_SOCKET_URL` on frontend)
- **Authentication:** Bearer Firebase ID Token (`Authorization: Bearer <token>`) verified by `verifyAuthToken` in `backend/authMiddleware.js`.

## 1. System & Config
- `GET /` — Root status endpoint.
- `GET /api/health` — Health check endpoint.
- `GET /api/config/firebase` — Returns public Firebase client configuration.
- `POST /api/admin/reset-data` — Resets and seeds mock data.

## 2. Authentication & Users
- `GET /api/auth/send-email-otp` & `POST /api/auth/send-email-otp` — Send Email OTP.
- `POST /api/auth/verify-email-otp` — Verify Email OTP.
- `POST /api/auth/register` — Register user.
- `POST /api/auth/login` — Login user.
- `POST /api/auth/sync` — Sync Firebase user with backend database.
- `GET /api/users/me` *(Auth)* — Get current user profile.
- `PUT /api/users/profile` *(Auth)* — Update user profile (`userUpdateSchema`).
- `POST /api/users/verify-email` *(Auth)* — Mark email verified.
- `POST /api/users/link-google` *(Auth)* — Link Google account.
- `POST /api/users/fcm-token` *(Auth)* — Register FCM push token (`fcmTokenSchema`).
- `POST /api/users/:id/block` *(Auth)* — Block a user.
- `POST /api/users/:id/report` *(Auth)* — Report a user.

## 3. Discovery, Matching & Valuation
- `GET /api/browse` *(Auth)* — Browse community members by skill/category/neighborhood.
- `GET /api/matches` *(Auth)* — Compute reciprocal 2-way matches (`matchingEngine.js`).
- `GET /api/valuation/evaluate` — Evaluate skill value (`skillValuationEngine.js`).
- `POST /api/valuation/compare` — Compare two skills for trade fairness.
- `POST /api/entanglement/recommend` — Recommend complementary skills (`skillEntanglementEngine.js`).
- `POST /api/master-optimizer/recommend` — Master trade optimization (`masterTradeOptimizer.js`).

## 4. Trades, Sessions, Safe Zones & Reviews
- `POST /api/trades` *(Auth)* — Create trade proposal.
- `GET /api/trades` *(Auth)* — List user trades.
- `PUT /api/trades/:id/status` *(Auth)* — Update trade status.
- `GET /api/sessions` & `GET /api/trades/sessions` *(Auth)* — List scheduled sessions.
- `PUT /api/sessions/:id/status` *(Auth)* — Update session status.
- `GET /api/sessions/:id/calendar-ics` — Download `.ics` calendar invite.
- `POST /api/sessions/:id/dispute` *(Auth)* — Open session dispute.
- `PUT /api/sessions/:id/resolve-dispute` *(Auth)* — Resolve session dispute.
- `GET /api/safe-zones/:neighborhood` — Get neighborhood safe zones (`safeZones.js`).
- `POST /api/safe-zones/analyze-custom-spot` — Analyze custom meeting spot.
- `POST /api/ai/suggest-agenda` — Suggest session agenda.
- `POST /api/reviews` *(Auth)* — Submit 2-step post-trade review.
- `GET /api/reviews/:userId` — Get public reviews for a user.
- `PATCH /api/reviews/:reviewId/visibility` *(Auth)* — Toggle review visibility.
- `GET /api/messages/:tradeId` *(Auth)* — Fetch trade chat history.

## 5. Pathway 2 & 3 (Learning) & Notifications
- `GET /api/learn/platforms` — List curated external courses (`coursesData.js`).
- `POST /api/learn/platforms/bookmark` *(Auth)* — Bookmark/unbookmark a course.
- `GET /api/learn/stories` *(Auth)* — List AI story quests.
- `POST /api/learn/stories/generate` *(Auth)* — Generate custom AI story quest.
- `POST /api/notifications/test-push` *(Auth)* — Trigger test FCM push notification.

## 6. WebSocket Events (`backend/socketHandler.js`)
- `join_trade_room` (`{ tradeId, userId }`) — Joins `trade_<tradeId>` room.
- `send_message` (`{ tradeId, text, senderId, senderName }`) — Persists message to `messages` and broadcasts to room.
