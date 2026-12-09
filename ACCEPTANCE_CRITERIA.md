# Acceptance Criteria — Bartexova

## 1. Existing & Verified Behavior (Code-Level)
- **AC-01 Authentication:** Given a protected endpoint (e.g., `GET /api/users/me`), when a request lacks a valid `Authorization: Bearer <token>` header, then `verifyAuthToken` returns `401 Unauthorized`.
- **AC-02 Disposable Email Rejection:** Given `userProfileSchema` in `backend/schemas.js`, when a user registers with a domain in `DISPOSABLE_DOMAINS`, then validation rejects the payload.
- **AC-03 Zero-Config Database Fallback:** Given `MONGODB_URI` is unset, when `backend/db.js` initializes, then it falls back to `MemoryCollection` without crashing.
- **AC-04 Reciprocal Matching:** Given `GET /api/matches`, when User A offers X and wants Y while User B offers Y and wants X, then `matchingEngine.js` returns User B as a reciprocal match.
- **AC-05 Real-Time Chat:** Given two users in `trade_<tradeId>`, when `send_message` is emitted, then `socketHandler.js` persists the message to `messages` and broadcasts it to the room.

## 2. Requirements for Incomplete / Unverified Areas
- **AC-06 Automated Test Execution:** `npm install` followed by `npm run lint`, `npm run build`, `npm run test:api`, and `npm run test:e2e` must pass in a configured Node.js environment.
- **AC-07 Rate Limiting (Proposed):** Auth and OTP endpoints should enforce request rate limits via `@fastify/rate-limit`.
