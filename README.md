# 🤝 Bartexova — Direct Peer-to-Peer Skill Trading Platform

[![Repository](https://img.shields.io/badge/GitHub-TheOrionGD%2FBartexova-blue?style=flat-square&logo=github)](https://github.com/TheOrionGD/Bartexova)
[![Package](https://img.shields.io/badge/Android-com.Bartexova.app-emerald?style=flat-square&logo=android)](https://theoriongd.github.io/Bartexova/public/release_landing.html)
[![Release](https://img.shields.io/badge/Release-v2.0.0%20Stable-amber?style=flat-square)](android/app/release/app-release.apk)
[![License](https://img.shields.io/badge/License-MIT-purple?style=flat-square)](PRIVACY_POLICY.md)

**Bartexova** is a mobile-first, comprehensive 3-Pathway skill empowerment platform. Members can exchange skills directly peer-to-peer, discover curated courses from online platforms like Coursera & HP LIFE, or learn through interactive AI storytelling tutor quests—without financial barriers.

---

## 🌟 3 Pathways Skill Ecosystem

### 🔄 Pathway 1: Skill Trade (Peer-to-Peer Barter)
* **Reciprocal 2-Way Match Engine:** Connects nearby members across **20 skill categories** (Tech, AI/ML, Design, Music, Languages, Culinary, Business, Trades, etc.) based on overlapping skills offered and requested.
* **Neighborhood Verification & Time Banking:** Neighborhood GPS verification and automatic **+1.0 Time Credit** allocation per completed trade session.

### 🎓 Pathway 2: Skill Learn (Online Platforms Hub)
* **Curated Course Aggregator:** Integrated discovery hub featuring top-rated courses from **Coursera**, **Great Learning**, **HP LIFE**, **Udemy**, **edX**, **freeCodeCamp**, and **Khan Academy**.
* **Search & Bookmarking:** Search by skill topic, filter by provider or category, toggle Free-only audit options, and save bookmarked courses to your profile's learning track.

### 📖 Pathway 3: Skill Learn (AI Interactive Storytelling Tutor)
* **Interactive Story Quests:** Pick featured skill adventures (*Python Code Investigator*, *Startup Pitch Negotiator*) or type any custom topic to generate an AI narrative quest.
* **Branching Choices & Concept Cards:** Real-world decision points with instant feedback, concept takeaway cheat sheets, chapter quizzes, XP progress, and profile completion badges.

---

## 🛠️ Technology Stack

| Layer | Technologies & Tools |
| :--- | :--- |
| **Frontend Web App** | React 19, Vite 6, Tailwind CSS, Zustand (State), Lucide Icons |
| **3 Pathways Modules** | `PathwaySelector`, `SkillLearnPlatforms`, `SkillLearnAIStory`, `BrowsePage` (20 Domains) |
| **Mobile Runtime** | Capacitor 7 (`@capacitor/app`, `@capacitor/push-notifications`, `@capacitor-firebase/authentication`) |
| **Backend API Server** | Node.js, Fastify Framework, MongoDB Atlas, Socket.io (Real-time Chat), Zod (Validation) |
| **Authentication & Security** | Firebase Authentication, Email OTP, HTTPS/TLS Encryption, Profanity/Toxicity Scanners |
| **Android Build** | Android Studio, Gradle, Signed APK (`android/app/release/app-release.apk`) |

---

## 📁 Repository Structure

```
Bartexova/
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
└── capacitor.config.json           # Capacitor Android Configuration (com.Bartexova.app)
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
* **Application Package:** `com.Bartexova.app` (11.5 MB)

---

## 🛡️ Privacy & Data Governance

* **Data Officer Email:** `hello.theoriongd@gmail.com`
* **Application Package:** `com.Bartexova.app`
* **Privacy Guarantee:** All communication is encrypted via HTTPS/TLS in transit. We **never** sell or trade personal information to third-party ad networks. Full account deletion rights are provided upon request. Read our full policy in [PRIVACY_POLICY.md](PRIVACY_POLICY.md) or [public/privacy.html](public/privacy.html).

---

## 📄 License & GitHub Repository

* **GitHub Repository:** [TheOrionGD/Bartexova](https://github.com/TheOrionGD/Bartexova)
* **License:** MIT License
