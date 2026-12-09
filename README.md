<table align="center" width="100%">
  <tr>
    <td align="center" style="border: 2px solid #C9A227; padding: 28px; background-color: #414A4C;">
      <h1 align="center"><strong>Bartexova</strong></h1>
      <p align="center">
        <em>Direct Peer-to-Peer Skill Trading &amp; 3-Pathway Empowerment Platform</em>
      </p>
    </td>
  </tr>
</table>

![Bartexova](https://img.shields.io/badge/Bartexova-v2.0.0-D4AF77?style=for-the-badge&labelColor=414A4C)
![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android%20(Capacitor%207)-C0C0C0?style=for-the-badge&labelColor=414A4C)
![Backend](https://img.shields.io/badge/Backend-Fastify%205%20%7C%20MongoDB%20%7C%20Socket.io-E5E4E2?style=for-the-badge&labelColor=414A4C)
![License](https://img.shields.io/badge/License-MIT-C9A227?style=for-the-badge&labelColor=414A4C)

## 1. Project Title and Tagline

Bartexova (`bartexova` v2.0.0, Android package `com.bartexova.app`) is a mobile-first, full-stack skill-exchange and learning ecosystem built with React 19, Vite 6, Tailwind CSS, Capacitor 7, Node.js, Fastify 5, MongoDB, and Socket.io. It enables community members to exchange skills directly peer-to-peer without monetary transactions, discover curated courses from external learning platforms, and complete interactive AI-assisted storytelling quests.

| Attribute | Verified Value |
| :--- | :--- |
| **Project Name** | Bartexova |
| **Version** | `2.0.0` (from `package.json`) |
| **Category** | Peer-to-Peer Skill Barter Marketplace & EdTech Mobile/Web Platform |
| **Android Package ID** | `com.bartexova.app` (from `capacitor.config.json`) |
| **Repository Remote** | `https://github.com/TheOrionGD/Bartexova.git` |
| **Primary Pathways** | 1. Skill Trade (P2P Barter), 2. Skill Learn (Online Platforms), 3. Skill Learn (AI Story Tutor) |
| **Backend Runtime** | Node.js (ESM), Fastify 5.2.1, Socket.io 4.8.1, MongoDB 6.13.0 (with `MemoryCollection` fallback) |
| **Frontend Runtime** | React 19.0.0, Vite 6.1.0, Tailwind CSS 3.4.17, Zustand 5.0.3, Three.js 0.185.1 |

## 2. Visual Showcase

Bartexova includes verified visual and branding assets stored directly in the repository's `public/`, `docs/`, `backend/`, and `android/` directories. No fabricated screenshots are included; instead, the verified repository assets and release artifacts are listed below.

| Asset | Relative Path | Purpose & Format |
| :--- | :--- | :--- |
| **Community Banner** | `backend/bartexova_community_banner.png` | High-resolution community banner image (945 KB PNG) |
| **App Icon** | `public/bartexova-icon.png` | Primary Bartexova application icon (462 KB PNG, mirrored in `docs/bartexova-icon.png`) |
| **Vector Favicon** | `public/favicon.svg` | Scalable SVG favicon (9.5 KB SVG, mirrored in `docs/favicon.svg`) |
| **Icon Set** | `public/icons.svg` | Vector icon sprite sheet (5.0 KB SVG, mirrored in `docs/icons.svg`) |
| **Android Splash** | `android/app/src/main/res/drawable/splash.png` | Native Android splash screen drawable |
| **Release Landing** | `public/release_landing.html` | Mobile-first HTML release page for v2.0.0 APK distribution |
| **Android APK** | `android/app/release/app-release.apk` | Compiled Android release package (11.5 MB, mirrored in `public/` and `docs/`) |

### Recommended Application Views to Capture
Because runtime UI screenshots are not committed as PNGs in the repository, the following live views would be valuable to capture when running the application locally:
1. **Landing & 3D Particle Canvas (`LandingPage.jsx` + `CinematicParticleCanvas.jsx`)**: Demonstrates the Three.js particle backdrop and entry point.
2. **Authentication & OTP Flow (`AuthPage.jsx`)**: Shows Firebase Google Sign-In and Email OTP verification.
3. **Skill Browse & 20-Domain Filter (`BrowsePage.jsx`)**: Displays nearby members, skill tags, and neighborhood filters.
4. **Reciprocal Match & Master Optimizer (`MatchesPage.jsx`)**: Shows 2-way matches, Skill Valuation scores, and Entanglement recommendations.
5. **Real-Time Trade Chat & Safe Zones (`TradesPage.jsx`)**: Shows Socket.io messaging, `.ics` calendar export, and neighborhood safe-zone selection.
6. **AI Storytelling Tutor (`SkillLearnAIStory.jsx`)**: Shows branching narrative quests, concept cards, and XP progress.

## 3. About the Project

### Background and Problem Statement
Traditional skill acquisition and tutoring marketplaces rely heavily on monetary payments, creating financial barriers for students, career-switchers, and independent learners. At the same time, many individuals possess valuable practical skills—ranging from programming and UI design to music, languages, and culinary arts—that they are willing to teach in exchange for learning another skill.

### Proposed Solution
Bartexova addresses this gap by combining **peer-to-peer skill bartering** with **structured self-paced learning** in a single unified platform:
- **Pathway 1 — Skill Trade (Peer-to-Peer Barter):** Members list `skillsOffered` and `skillsWanted` across 20 skill categories. A reciprocal matching engine (`matchingEngine.js`) pairs nearby members who have complementary needs, supported by a Time-Banking ledger (starting at `2.0` time credits by default in `schemas.js` and awarding credits on completed sessions).
- **Pathway 2 — Skill Learn (Online Platforms Hub):** A curated course aggregator (`coursesData.js`) indexing courses from external providers such as Coursera, Great Learning, HP LIFE, Udemy, edX, freeCodeCamp, and Khan Academy, complete with search, filtering, and profile bookmarking.
- **Pathway 3 — Skill Learn (AI Interactive Storytelling Tutor):** An interactive narrative learning module (`SkillLearnAIStory.jsx`) offering featured quests (*Python Code Investigator*, *Startup Pitch Negotiator*) and custom topic story generation with branching choices, concept takeaway cards, and XP tracking.

### Target Users
- **Peer Learners & Mentors:** Individuals seeking 1-on-1 skill exchanges without financial cost.
- **Self-Directed Students:** Learners looking for curated free/audit courses or interactive story-based practice.
- **Mobile-First Community Members:** Android users running the Capacitor-packaged native app (`com.bartexova.app`) with geolocation, push notifications, and haptic feedback.

### Implementation Status
Bartexova v2.0.0 is **implemented** across frontend (`src/`), backend (`backend/`), and Android (`android/`). The backend supports both MongoDB Atlas/local MongoDB (`MONGODB_URI`) and a built-in zero-config in-memory fallback (`MemoryCollection` in `backend/db.js`). Note that `node_modules` is not committed to the repository, so dependencies must be installed via `npm install` before running or testing.

## 4. Why This Project Matters

### Practical Relevance
1. **Zero-Cost Skill Mobility:** By replacing currency with reciprocal skill trades and time credits, Bartexova lowers the barrier to acquiring high-demand technical and creative skills.
2. **Hyper-Local Trust & Safety:** Unlike anonymous online forums, Bartexova incorporates neighborhood-level matching, GPS coordinate support (`latitude`, `longitude`, `isAndroidDevice`), curated safe meeting zones (`safeZones.js`), and a two-step post-trade review modal (private safety audit + public skill endorsement).
3. **Multi-Modal Learning Continuity:** When a peer match is not immediately available, users are not blocked—they can seamlessly pivot to Pathway 2 (curated external courses) or Pathway 3 (interactive AI storytelling quests) within the same app.

### Value Provided
- **Algorithmic Fairness:** The `skillValuationEngine.js` and `masterTradeOptimizer.js` modules evaluate skill complexity and market demand to help users compare trade fairness.
- **Cross-Platform Reach:** A single React 19 + Vite codebase serves both web browsers and native Android devices via Capacitor 7.
- **Zero-Config Local Evaluation:** Developers can evaluate the entire API and frontend locally without provisioning an external MongoDB instance, thanks to `MemoryCollection` in `backend/db.js`.

### Current Limitations
- **In-Memory Fallback Persistence:** When `MONGODB_URI` is not configured, `MemoryCollection` stores data in RAM; all state resets when the Node.js process restarts.
- **Firebase & Email Dependencies:** Production Google OAuth, Push Notifications (FCM), and transactional Email OTPs require external credentials (`FIREBASE_SERVICE_ACCOUNT_KEY`, `RESEND_API_KEY` / `BREVO_API_KEY` / `SENDGRID_API_KEY` / `SMTP_USER`). Without them, the backend falls back to standalone/console modes.
- **Test Verification Pending:** End-to-end test scripts (`testApi.js`, `testEndToEnd.js`, `testEndToEndPhase2.js`) exist in `backend/`, but could not be executed in this audit because `node_modules` is not installed.

## 5. Key Features

### Implemented Features

1. **Reciprocal 2-Way Skill Matching (`backend/matchingEngine.js`)**
   - **Purpose:** Connects users where User A offers a skill User B wants, and User B offers a skill User A wants.
   - **How It Works:** Evaluates `skillsOffered` and `skillsWanted` arrays, neighborhood proximity, and blocked-user exclusions.
   - **Status:** Implemented in `backend/matchingEngine.js` and exposed via `GET /api/matches` and `GET /api/browse`.

2. **Skill Valuation & Master Trade Optimizer (`skillValuationEngine.js`, `skillEntanglementEngine.js`, `masterTradeOptimizer.js`)**
   - **Purpose:** Scores skill value, identifies complementary skill clusters ("entanglement"), and recommends optimal trade pairings.
   - **How It Works:** Exposes `GET /api/valuation/evaluate`, `POST /api/valuation/compare`, `POST /api/entanglement/recommend`, and `POST /api/master-optimizer/recommend`.
   - **Status:** Implemented.

3. **Time-Banking Credit Ledger (`backend/schemas.js`, `backend/server.js`)**
   - **Purpose:** Tracks community contribution hours.
   - **How It Works:** New user profiles initialize with `timeCredits: 2.0` and a `creditLedger` array. Completed trade sessions update participant balances.
   - **Status:** Implemented.

4. **Real-Time Trade Chat (`backend/socketHandler.js`, `src/services/socket.js`)**
   - **Purpose:** Enables live messaging between matched trade partners.
   - **How It Works:** Socket.io rooms (`trade_<tradeId>`) persist messages to the `messages` collection and broadcast updates in real time.
   - **Status:** Implemented.

5. **Neighborhood Safe Zones & `.ics` Calendar Export (`backend/safeZones.js`, `backend/server.js`)**
   - **Purpose:** Suggests vetted public meeting spots and exports scheduled sessions to device calendars.
   - **How It Works:** `GET /api/safe-zones/:neighborhood` and `POST /api/safe-zones/analyze-custom-spot` provide venue safety metadata; `GET /api/sessions/:id/calendar-ics` generates an iCalendar file.
   - **Status:** Implemented.

6. **Two-Step Post-Trade Review & Verified Badge (`src/components/ReviewModal.jsx`, `backend/server.js`)**
   - **Purpose:** Collects both private safety feedback and public skill endorsements.
   - **How It Works:** `POST /api/reviews` records ratings and updates reputation; `PATCH /api/reviews/:reviewId/visibility` toggles review visibility.
   - **Status:** Implemented.

7. **Pathway 2: Online Platforms Course Hub (`backend/coursesData.js`, `src/components/SkillLearnPlatforms.jsx`)**
   - **Purpose:** Aggregates curated courses from Coursera, Great Learning, HP LIFE, Udemy, edX, freeCodeCamp, and Khan Academy.
   - **How It Works:** `GET /api/learn/platforms` serves filterable course data; `POST /api/learn/platforms/bookmark` saves courses to `user.savedCourses`.
   - **Status:** Implemented.

8. **Pathway 3: AI Interactive Storytelling Tutor (`src/components/SkillLearnAIStory.jsx`, `backend/server.js`)**
   - **Purpose:** Delivers gamified, branching narrative quests for skill learning.
   - **How It Works:** `GET /api/learn/stories` and `POST /api/learn/stories/generate` provide story chapters, quizzes, and XP tracking.
   - **Status:** Implemented.

9. **Multi-Provider Authentication & Email OTP (`backend/authMiddleware.js`, `backend/server.js`)**
   - **Purpose:** Secures API routes and verifies user identity.
   - **How It Works:** Supports Firebase ID tokens (`verifyAuthToken`), Email OTP (`/api/auth/send-email-otp`, `/api/auth/verify-email-otp`), and disposable email domain blocking (`DISPOSABLE_DOMAINS` in `schemas.js`).
   - **Status:** Implemented.

10. **Native Android Integration (`capacitor.config.json`, `src/services/nativeUX.js`, `src/services/location.js`)**
    - **Purpose:** Provides native mobile capabilities on Android 8.0+ (API 26–35).
    - **How It Works:** Integrates `@capacitor/geolocation`, `@capacitor/haptics`, `@capacitor/keyboard`, `@capacitor/push-notifications`, `@capacitor/status-bar`, and `@capacitor-firebase/authentication`.
    - **Status:** Implemented and compiled into `android/app/release/app-release.apk`.

## 6. How It Works

### End-to-End System Flow

```mermaid
flowchart LR
    %% Silver & Gold Palette Styling
    classDef client fill:#F8F6F0,stroke:#C0C0C0,stroke-width:2px,color:#414A4C
    classDef server fill:#414A4C,stroke:#D4AF77,stroke-width:2px,color:#F8F6F0
    classDef data fill:#E5E4E2,stroke:#C9A227,stroke-width:2px,color:#414A4C

    User["User (Web / Android APK)"]:::client
    React["React 19 + Zustand Store"]:::client
    Fastify["Fastify 5 API Server (:4000)"]:::server
    Socket["Socket.io Real-Time Hub"]:::server
    Engines["Matching, Valuation & Optimizer Engines"]:::server
    DB["MongoDB / MemoryCollection"]:::data
    Firebase["Firebase Auth & FCM"]:::data

    User --> React
    React -->|REST / JSON + Bearer Token| Fastify
    React -->|WebSocket| Socket
    Fastify --> Engines
    Fastify --> DB
    Socket --> DB
    Fastify -->|Token Verify / Push| Firebase
```

1. **Initialization:** The React app (`src/main.jsx`, `src/App.jsx`) initializes Zustand state (`useStore.js`), connects to Firebase (`src/services/firebase.js`), and establishes a Socket.io connection (`src/services/socket.js`).
2. **Authentication:** Users sign in via Google OAuth or Email OTP. The backend (`authMiddleware.js`) verifies the Firebase ID token or issues/validates OTPs, syncing the user profile via `POST /api/auth/sync`.
3. **Skill Discovery & Matching:** Users browse members (`GET /api/browse`) or request reciprocal matches (`GET /api/matches`). The backend filters out blocked users and scores compatibility.
4. **Trade Negotiation & Sessions:** Users propose trades (`POST /api/trades`), update trade statuses (`PUT /api/trades/:id/status`), chat in real time (`join_trade_room`, `send_message`), and schedule sessions (`GET /api/sessions`, `PUT /api/sessions/:id/status`).
5. **Completion & Feedback:** After a session completes, participants submit a 2-step review (`POST /api/reviews`), updating reputation scores and time credits.

## 7. Technology Stack

| Layer | Technology | Version (from `package.json`) | Purpose in Bartexova |
| :--- | :--- | :--- | :--- |
| **Frontend UI** | React | `^19.0.0` | Component-based UI rendering (`src/pages/`, `src/components/`) |
| **Build Tool** | Vite | `^6.1.0` | Fast HMR dev server (`:5173`) and production bundler (`dist/`) |
| **Styling** | Tailwind CSS | `^3.4.17` | Utility-first styling with custom tokens in `tailwind.config.js` |
| **State Management** | Zustand | `^5.0.3` | Lightweight global client state (`src/store/useStore.js`) |
| **3D Graphics** | Three.js | `^0.185.1` | Interactive particle background (`src/CinematicParticleCanvas.jsx`) |
| **Icons & Effects** | Lucide React, Canvas Confetti | `^0.475.0`, `^1.9.4` | UI iconography and reward celebration animations |
| **Mobile Runtime** | Capacitor | `^7.0.0` | Native Android wrapper (`com.bartexova.app`) |
| **Backend Server** | Fastify | `^5.2.1` | High-performance REST API server (`backend/server.js` on `:4000`) |
| **Real-Time** | Socket.io / Socket.io-client | `^4.8.1` | Bi-directional trade chat rooms (`backend/socketHandler.js`) |
| **Database** | MongoDB Driver | `^6.13.0` | Persistent storage with `MemoryCollection` fallback (`backend/db.js`) |
| **Validation** | Zod | `^3.24.2` | Request payload & schema validation (`backend/schemas.js`) |
| **Auth & Push** | Firebase / Firebase Admin | `^11.3.0` / `^13.10.0` | Client OAuth, server token verification, and FCM push |
| **Email** | Nodemailer | `^9.0.3` | SMTP email delivery (alongside Resend, Brevo, SendGrid HTTP APIs) |
| **Linting** | ESLint | `^9.39.5` | Code quality checks (`eslint.config.js`) |

## 8. Application Preview

Bartexova's frontend (`src/pages/`) is organized into six primary views:

1. **Landing Page (`src/pages/LandingPage.jsx`)**: Features the `CinematicParticleCanvas` 3D background, platform overview, and entry points to the 3 Pathways.
2. **Authentication Page (`src/pages/AuthPage.jsx`)**: Supports Google Sign-In, Email/Password registration, and Email OTP verification.
3. **Browse Page (`src/pages/BrowsePage.jsx`)**: Displays community members across 20 skill categories with search and neighborhood filtering.
4. **Matches Page (`src/pages/MatchesPage.jsx`)**: Highlights reciprocal 2-way matches, skill valuation comparisons, and master trade optimizer recommendations.
5. **Trades Page (`src/pages/TradesPage.jsx`)**: Manages active trade proposals, real-time Socket.io chat, safe-zone selection, session scheduling, `.ics` calendar export, and dispute reporting.
6. **Profile Page (`src/pages/ProfilePage.jsx`)**: Displays user bio, `skillsOffered`, `skillsWanted`, Time-Banking credit balance, saved courses, AI story XP, and verification badges.

## 9. Getting Started

### Prerequisites
- **Node.js:** v18+ and `npm`
- **MongoDB (Optional):** MongoDB Atlas URI or local MongoDB instance (if omitted, `backend/db.js` automatically uses `MemoryCollection`)
- **Android Studio & JDK (Optional):** Required only for building or running the Android APK

### Installation & Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/TheOrionGD/Bartexova.git
   cd Bartexova
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables (Optional for local standalone mode):**
   Copy `.env.example` to `.env` (or `backend/.env`) and populate any desired keys (e.g., `MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `SMTP_USER`).

4. **Start both Backend and Frontend:**
   ```bash
   npm run dev:all
   ```
   Or start them separately:
   ```bash
   # Terminal 1: Fastify API Server (http://localhost:4000)
   npm run server

   # Terminal 2: Vite Frontend Dev Server (http://localhost:5173)
   npm run dev
   ```
   On Windows, you can also run `start_system.bat` to launch both servers in separate terminal windows.

### Seed & Reset Data
```bash
# Reset database and seed mock data
npm run reset:data

# Purge database without seeding
npm run purge:data
```

### Android Capacitor Workflow
```bash
# 1. Build Vite production bundle into dist/
npm run build

# 2. Sync web assets into android/
npx cap sync android

# 3. Open in Android Studio
npx cap open android
```

## 10. How to Use

1. **Create an Account:** Open `http://localhost:5173` (or launch the Android APK), navigate to `AuthPage`, and sign in with Google or register with Email + OTP.
2. **Set Up Your Profile:** In `ProfilePage`, add your `neighborhood`, `skillsOffered`, and `skillsWanted` (each with a title and category).
3. **Explore Pathway 1 (Skill Trade):**
   - Visit `BrowsePage` to search members by skill or category.
   - Visit `MatchesPage` to view algorithmic 2-way matches.
   - Propose a trade, chat in `TradesPage`, pick a Safe Zone, and schedule a session.
   - After completing the session, submit the 2-step `ReviewModal` to award/receive Time Credits.
4. **Explore Pathway 2 (Online Platforms):** Open `SkillLearnPlatforms` to filter curated courses by provider or free-audit status, and bookmark courses to your profile.
5. **Explore Pathway 3 (AI Story Tutor):** Open `SkillLearnAIStory` to play featured quests or generate a custom topic quest, answer chapter quizzes, and earn XP.

## 11. Project Highlights

- **Zero-Config `MemoryCollection` Fallback:** `backend/db.js` implements a MongoDB-compatible in-memory collection class (`find`, `findOne`, `insertOne`, `updateOne`, `findOneAndUpdate`, `countDocuments`), allowing the full backend to run without a database server.
- **Multi-Provider Email Resilience:** `backend/server.js` supports four email delivery paths—Resend (`RESEND_API_KEY`), Brevo (`BREVO_API_KEY`), SendGrid (`SENDGRID_API_KEY`), and Nodemailer SMTP (`SMTP_USER`/`SMTP_PASS`)—automatically falling back if one is unconfigured.
- **Algorithmic Trade Optimization:** Beyond simple keyword matching, Bartexova includes `skillValuationEngine.js`, `skillEntanglementEngine.js`, and `masterTradeOptimizer.js` to evaluate trade fairness and recommend multi-skill pathways.
- **Safety-First Design:** Includes disposable email domain blocking (`DISPOSABLE_DOMAINS` in `schemas.js`), neighborhood safe-zone analysis (`safeZones.js`), user blocking/reporting, session dispute resolution, and a 2-step private/public review flow.

## 12. Technical Overview

### Directory Architecture
- `backend/`: Fastify 5 server (`server.js`), MongoDB/Memory driver (`db.js`), Zod schemas (`schemas.js`), Firebase auth middleware (`authMiddleware.js`), Socket.io handler (`socketHandler.js`), and domain engines (`matchingEngine.js`, `skillValuationEngine.js`, `skillEntanglementEngine.js`, `masterTradeOptimizer.js`, `safeZones.js`, `coursesData.js`).
- `src/`: React 19 application with `pages/`, `components/`, `services/` (`api.js`, `firebase.js`, `location.js`, `nativeUX.js`, `notifications.js`, `socket.js`), and `store/useStore.js`.
- `android/`: Capacitor 7 Android project (`com.bartexova.app`) with pre-built `app-release.apk`.
- `public/` & `docs/`: Static assets, GitHub Pages landing pages (`index.html`, `release_landing.html`, `privacy.html`), and APK distribution copies.
- `patent_assets/` & `muur/`: Patent specification documents and figure generation scripts.

## 13. Security and Reliability

- **Authentication:** `verifyAuthToken` in `backend/authMiddleware.js` validates Firebase Bearer tokens on protected endpoints.
- **Input Validation:** `backend/schemas.js` enforces strict Zod schemas on user profiles, skills, and updates, and rejects known disposable email domains.
- **Secret Management:** Sensitive credentials (`MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `SMTP_PASS`, `RESEND_API_KEY`, `BREVO_API_KEY`, `SENDGRID_API_KEY`) are read from environment variables via `dotenv`.
- **Known Limitations:**
  - `server.js` contains fallback mock Firebase client config values for standalone local execution; production deployments must supply real Firebase project credentials.
  - Rate limiting is not configured at the Fastify middleware level in `server.js`.

## 14. Testing and Deployment

### Test Scripts (from `package.json`)
- `npm run test:api` (`node backend/testApi.js`)
- `npm run test:e2e` (`node backend/testEndToEnd.js`)
- `npm run test:e2e:phase2` (`node backend/testEndToEndPhase2.js`)
- `npm run lint` (`eslint .`)
- `npm run build` (`vite build`)

*Note: In the current workspace, `node_modules` is not installed, so `npm run lint` and `npm run build` could not be executed until `npm install` is run.*

### Deployment Artifacts
- **Android APK:** `android/app/release/app-release.apk` (11.5 MB, `com.bartexova.app`, Android 8.0+ / API 26–35).
- **GitHub Pages:** `docs/index.html`, `docs/release_landing.html`, and `docs/.nojekyll` are configured for static release hosting.

## 15. Future Improvements

- **Automated CI/CD Pipeline:** Add GitHub Actions workflows to run `npm run lint`, `npm run build`, and backend API/E2E tests on every pull request.
- **API Rate Limiting:** Add `@fastify/rate-limit` to protect authentication and OTP endpoints (`/api/auth/send-email-otp`, `/api/auth/login`).
- **Persistent Session Store for OTPs:** Move in-memory OTP/rate state to Redis or MongoDB TTL collections for multi-instance horizontal scaling.
- **Expanded Automated Test Coverage:** Add React component tests (e.g., Vitest + React Testing Library) for `src/pages/` and `src/components/`.

## 16. Skills Demonstrated

- **Full-Stack JavaScript/ESM:** React 19, Vite 6, Node.js, Fastify 5, Express-style routing, and Socket.io.
- **Mobile Engineering:** Capacitor 7 Android packaging, native geolocation, haptics, push notifications, and Firebase native auth.
- **Database & Schema Design:** MongoDB document modeling, in-memory fallback engineering (`MemoryCollection`), and Zod runtime validation.
- **Algorithmic Problem Solving:** Reciprocal 2-way matching, skill valuation scoring, and trade optimization.
- **Security & Governance:** Firebase Admin token verification, disposable email filtering, and privacy policy documentation.

## 17. Author Profile,collaboration,guidance...

- **GitHub:** [https://github.com/TheOrionGD](https://github.com/TheOrionGD)
- **LinkedIn:** [https://www.linkedin.com/in/theoriongd/](https://www.linkedin.com/in/theoriongd/) *(Note: External LinkedIn profile destination was not fetched/verified in this session.)*

- **Collaborators (from GitHub_Repository_Audit.xlsx):**
  - TheOrionGD (Admin, Accepted): https://github.com/TheOrionGD
  - ABDUL-RAZEEK-A (Write, Pending): https://github.com/ABDUL-RAZEEK-A
  - arjunestudios-sys (Write, Pending): https://github.com/arjunestudios-sys
## 18. License and Acknowledgements

- **License:** MIT License (see [LICENSE](LICENSE)). Copyright holder: `TheOrionGD`.
- **Acknowledgements:** Built with open-source libraries including React, Vite, Tailwind CSS, Zustand, Three.js, Lucide React, Fastify, Socket.io, MongoDB Node.js Driver, Zod, Firebase, Nodemailer, and Capacitor.
