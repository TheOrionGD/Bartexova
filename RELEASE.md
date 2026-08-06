# 🚀 Barterly v2.0.0 — Official Android Release

[![Package](https://img.shields.io/badge/Android-com.barterly.app-emerald?style=flat-square&logo=android)](https://theoriongd.github.io/Barterly/public/release_landing.html)
[![Release](https://img.shields.io/badge/Release-v2.0.0%20Stable-amber?style=flat-square)](android/app/release/app-release.apk)
[![License](https://img.shields.io/badge/License-MIT-purple?style=flat-square)](PRIVACY_POLICY.md)
[![Size](https://img.shields.io/badge/APK%20Size-11.5%20MB-blue?style=flat-square)](#-release-assets--checksums)

We are thrilled to announce the official release of **Barterly v2.0.0 for Android** (`com.barterly.app`). Barterly is a mobile-first, peer-to-peer skill trading platform where talent is currency. Swap skills 1-on-1, earn time credits, and build verified peer endorsements without money.

---

## ✨ What's New in v2.0.0

### 🔄 Reciprocal Skill Matching Engine
- Algorithmically connects nearby members based on mutual skill needs (e.g., *React Coding for Spanish Lessons*).
- Integrated neighborhood GPS verification (`isAndroidDevice: true`) for hyper-local community bartering.

### ⏳ Time-Banking Ledger
- Automatic credit allocation: Members earn **+1.0 Time Credit** upon completing a trade session.
- Real-time immutable transaction ledger tracking earned and redeemed credits.

### 🔒 Dual Post-Trade Feedback System
- **Step 1: Private Safety Audit (Required):** Confidential operational feedback (punctuality, skill delivery, safety checklist) sent directly to safety moderators.
- **Step 2: Public Skill Endorsement (Optional):** Public 1–5 star rating score, single-tap skill tags (`Clear Explainer`, `Technical Pro`, `Super Patient`), written testimonials, and profile visibility controls.

### 🛡️ Verified Community Member Badge
- Systemic platform accreditation automatically awarded when achieving:
  - **≥ 5** completed trade sessions
  - **≥ 4.5** average public endorsement rating
  - **≥ 90%** message response rate
  - Identity & Email verification

### 📱 Native Android Runtime & FCM Push Notifications
- Native Android build powered by **Capacitor 7** (`com.barterly.app`).
- Full Firebase Cloud Messaging (FCM) integration for instant trade requests and session reminders.

---

## 📦 Release Assets & Checksums

| Asset Name | Target Platform | File Size | Cloud URL |
| :--- | :--- | :--- | :--- |
| [`app-release.apk`](android/app/release/app-release.apk) | Android 8.0+ | **11.5 MB** | [Direct APK Download](https://theoriongd.github.io/Barterly/public/app-release.apk) |
| [`release_landing.html`](public/release_landing.html) | Web / Mobile | 23 KB | [Live GitHub Pages Landing Page](https://theoriongd.github.io/Barterly/public/release_landing.html) |

### 🔐 SHA256 Verification Checksum
```text
C4DCB46A77301A8ACE90B171E8A3EB51F99EF4DE547A7CCABB35CEB633F3CF05  app-release.apk
```

---

## 📲 How to Install on Android

1. **Download APK**: Download [`app-release.apk`](android/app/release/app-release.apk) (11.5 MB) directly to your Android device.
2. **Enable Unknown Sources**: When prompted by Android Settings, enable **"Allow from this source"** for your browser or file manager.
3. **Install & Launch**: Tap **Install** to open `com.barterly.app`, register your profile, and start bartering skills!

---

## 🛠️ Technical Specifications

- **Package Name:** `com.barterly.app`
- **Minimum Android Version:** Android 8.0 (API Level 26)
- **Target SDK Version:** Android 15 (API Level 35)
- **Frontend Stack:** React 19, Vite 6, Tailwind CSS, Zustand, Lucide Icons
- **Backend Stack:** Node.js, Fastify 5, MongoDB Atlas, Socket.io, Firebase Auth
- **Data Governance & Privacy:** Read our [Privacy Policy](PRIVACY_POLICY.md) or visit [privacy.html](public/privacy.html). Support contact: `hello.theoriongd@gmail.com`.
