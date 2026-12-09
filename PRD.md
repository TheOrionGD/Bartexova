# Product Requirements Document (PRD) — Bartexova

## 1. Product Overview
**Bartexova** (`v2.0.0`, Android package `com.bartexova.app`) is a mobile-first, 3-Pathway skill empowerment platform that enables users to exchange skills peer-to-peer without monetary barriers, discover curated online courses, and learn through interactive AI storytelling quests.

## 2. Problem Statement
Monetary tutoring and paid course platforms create financial barriers for learners, while skilled individuals lack a structured, trustworthy, hyper-local mechanism to trade their expertise directly for skills they want to learn.

## 3. Target Audience
- **Peer Learners & Mentors:** Individuals seeking 1-on-1 skill bartering across 20+ domains.
- **Self-Directed Learners:** Students discovering free/audit courses or interactive story quests.
- **Mobile-First Community Members:** Android users utilizing GPS neighborhood verification and push notifications.

## 4. Product Objectives
1. Enable reciprocal 2-way skill matching with zero financial cost.
2. Provide a Time-Banking credit ledger (`timeCredits`, default `2.0`) to incentivize completed sessions.
3. Ensure community safety via neighborhood safe zones, disposable email blocking, and 2-step post-trade reviews.
4. Offer continuous learning via Pathway 2 (Online Platforms Hub) and Pathway 3 (AI Storytelling Tutor).

## 5. Functional Requirements (Implemented)
- **FR-01 Authentication:** Firebase Google Sign-In, Email/Password registration, and Email OTP verification (`/api/auth/*`).
- **FR-02 Profile & Skills:** Users manage `skillsOffered`, `skillsWanted`, `neighborhood`, `bio`, and `blockedUsers` (`/api/users/profile`).
- **FR-03 Browse & Reciprocal Matching:** Filter community members (`/api/browse`) and compute 2-way matches (`/api/matches`).
- **FR-04 Valuation & Optimization:** Evaluate skill value (`/api/valuation/*`), entanglement (`/api/entanglement/recommend`), and master trade optimization (`/api/master-optimizer/recommend`).
- **FR-05 Trade & Session Lifecycle:** Propose trades (`/api/trades`), chat in real time via Socket.io, schedule sessions (`/api/sessions`), export `.ics` calendar files, and resolve disputes.
- **FR-06 Reviews & Reputation:** Submit 2-step private safety audit + public skill endorsement (`/api/reviews`).
- **FR-07 Pathway 2 & 3:** Browse/bookmark external courses (`/api/learn/platforms*`) and play/generate AI story quests (`/api/learn/stories*`).

## 6. Non-Functional Requirements
- **NFR-01 Cross-Platform:** Web (React 19 + Vite 6) and Android 8.0+ (Capacitor 7).
- **NFR-02 Zero-Config Fallback:** Backend operates with `MemoryCollection` when `MONGODB_URI` is unset.
- **NFR-03 Input Validation:** All core payloads validated with Zod (`backend/schemas.js`).

## 7. Known Limitations & Proposed Future Requirements
- **Limitations:** In-memory fallback data resets on server restart; `node_modules` must be installed locally; rate limiting is not yet configured on Fastify routes.
- **Proposed Future:** Automated CI/CD test execution, `@fastify/rate-limit` integration, and Redis-backed OTP/session storage.
