# 🤝 Barterly — Direct Peer-to-Peer Skill Trading Platform

[![Repository](https://img.shields.io/badge/GitHub-TheOrionGD%2FBarterly-blue?style=flat-square&logo=github)](https://github.com/TheOrionGD/Barterly)
[![Package](https://img.shields.io/badge/Android-com.barterly.app-emerald?style=flat-square&logo=android)](https://theoriongd.github.io/Barterly/public/release_landing.html)
[![Release](https://img.shields.io/badge/Release-v2.0.0%20Stable-amber?style=flat-square)](android/app/release/app-release.apk)
[![License](https://img.shields.io/badge/License-MIT-purple?style=flat-square)](PRIVACY_POLICY.md)

**Barterly** is a mobile-first, peer-to-peer skill trading platform where human talent is currency. Members exchange skills directly (e.g., *React Coding for Spanish Lessons*, *UI/UX Figma Audits for Guitar Lessons*), earn time credits, build public reputation, and exchange knowledge safely—without spending money.

---

## 🌟 Key System Features

### 1. 🔄 Reciprocal Skill Matching Engine
* Two-sided matching algorithm connecting nearby members based on overlapping skills offered and requested.
* Neighborhood GPS verification (`isAndroidDevice: true`) for local community trading.

### 2. ⏳ Time-Banking Ledger
* Automatic credit allocation: Every member earns **+1.0 Time Credit** upon completing a trade session.
* Immutable transaction history tracking credit accumulation and usage.

### 3. 🔒 Dual Post-Trade Feedback System
* **Step 1: Private Platform Safety Audit (Required):** Confidential operational feedback (punctuality, skill delivery, safety checklist) visible strictly to platform safety admins.
* **Step 2: Public Skill Endorsement (Optional, <20s UX):** Public 1–5 star rating score, single-tap skill tags (`Clear Explainer`, `Technical Pro`, `Super Patient`), written testimonial, and profile visibility controls (Hide/Unhide toggle).

### 4. 🛡️ Verified Community Member Badge
* Systemic platform accreditation automatically awarded when achieving:
  * ≥ 5 completed trade sessions
  * ≥ 4.5 average public endorsement rating
  * ≥ 90% message response rate
  * Identity/Email verification

### 5. 📱 Native Android APK & FCM Push Notifications
* Built for Android via **Capacitor 7** (`com.barterly.app`).
* Integrated Firebase Cloud Messaging (FCM) for real-time trade alerts and session start reminders.

---

## 🛠️ Technology Stack

| Layer | Technologies & Tools |
| :--- | :--- |
| **Frontend Web App** | React 18, Vite 6, Tailwind CSS, Zustand (State), Lucide Icons |
| **Mobile Runtime** | Capacitor 7 (`@capacitor/app`, `@capacitor/push-notifications`, `@capacitor-firebase/authentication`) |
| **Backend API Server** | Node.js, Fastify Framework, MongoDB Atlas, Socket.io (Real-time Chat), Zod (Validation) |
| **Authentication & Security** | Firebase Authentication, Email OTP, HTTPS/TLS Encryption, Profanity/Toxicity Scanners |
| **Android Build** | Android Studio, Gradle, Signed APK (`android/app/release/app-release.apk`) |

---

## 📁 Repository Structure

```
barterly/
├── android/                        # Android Studio Project & Gradle configuration
│   └── app/release/app-release.apk  # Compiled Release APK (11.5 MB)
├── backend/                        # Fastify API Server & Database Schemas
│   ├── server.js                   # API Endpoints & Fastify Server
│   ├── db.js                       # MongoDB Driver & Reputation Recalculator
│   ├── schemas.js                  # Zod Validation Schemas
│   └── matchingEngine.js           # 2-Way Match Algorithm
├── public/                         # Public Assets & Landing Pages
│   ├── app-release.apk             # Direct APK Download Copy
│   ├── release_landing.html        # High-Fidelity Mobile-First Release Landing Page
│   └── privacy.html                # Standalone Privacy Policy Page
├── src/                            # React Web Application
│   ├── components/                 # ReviewModal (2-Step Flow), Navbar, TradeCard, etc.
│   ├── pages/                      # LandingPage, BrowsePage, ProfilePage, TradesPage
│   ├── services/                   # API Client, Firebase Service, Notifications
│   └── store/                      # Zustand Store (useStore.js)
├── PRIVACY_POLICY.md               # Official Privacy Policy Governance Document
└── capacitor.config.json           # Capacitor Android Configuration (com.barterly.app)
```

---

## 🚀 Quick Start & Installation

### 1. Prerequisites
* Node.js v18+ & npm
* MongoDB Atlas connection URI (or local MongoDB)
* Android Studio & SDK (for mobile builds)

### 2. Backend Server Setup
```bash
# Navigate to project root and install backend dependencies
npm install

# Start backend server (runs on http://localhost:4000)
npm run start:backend
# or
node backend/server.js
```

### 3. Frontend Web App Setup
```bash
# Start Vite development server (runs on http://localhost:5173)
npm run dev
```

---

## 📱 Capacitor Android Commands

### Sync Web Assets to Android
```bash
# 1. Build Vite production bundle
npm run build

# 2. Sync web bundle (dist/) into Capacitor Android project
npx cap sync android
```

### Open Android Studio
```bash
# Open android/ project in Android Studio to build APK or run on emulator
npx cap open android
```

### Direct Release APK Download
The compiled production Android package is available directly in the repository:
* **File Location:** [android/app/release/app-release.apk](android/app/release/app-release.apk)
* **Public Web Link:** [public/release_landing.html](public/release_landing.html)
* **Application Package:** `com.barterly.app` (11.5 MB)

---

## 🛡️ Privacy & Data Governance

* **Data Officer Email:** `hello.theoriongd@gmail.com`
* **Application Package:** `com.barterly.app`
* **Privacy Guarantee:** All communication is encrypted via HTTPS/TLS in transit. We **never** sell or trade personal information to third-party ad networks. Full account deletion rights are provided upon request. Read our full policy in [PRIVACY_POLICY.md](PRIVACY_POLICY.md) or [public/privacy.html](public/privacy.html).

---

## 📄 License & GitHub Repository

* **GitHub Repository:** [TheOrionGD/Barterly](https://github.com/TheOrionGD/Barterly)
* **License:** MIT License
