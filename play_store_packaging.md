# Barterly — Play Store Packaging & Release Readiness (`com.barterly.app`)

This document contains the complete package configuration, signing instructions, Privacy Policy references, and the itemized **Google Play Console Data Safety Questionnaire Checklist** for publishing **Barterly** to the Google Play Store.

---

## 1. Store Listing & App Icon Asset

![Barterly 512x512 Play Store App Icon](C:\Users\godfr\.gemini\antigravity-ide\brain\fd8ba1f3-434a-4ca3-84eb-d359d894281c\barterly_playstore_icon_1785478683862.png)

- **Application ID / Package**: `com.barterly.app`
- **App Name**: Barterly
- **Category**: Productivity / Social Skills Exchange
- **Icon Resolution**: 512 x 512 PNG

---

## 2. Release Keystore & Signing Setup

### A. Generate Release Keystore
Run the following command in PowerShell / Terminal to generate your production release keystore file:

```bash
keytool -genkey -v -keystore android/app/barterly-release.keystore \
  -alias barterly \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### B. Configure Gradle Properties
Add signing credentials to `android/gradle.properties` (or set environment variables):

```properties
RELEASE_STORE_FILE=barterly-release.keystore
RELEASE_STORE_PASSWORD=YourSecureKeystorePassword
RELEASE_KEY_ALIAS=barterly
RELEASE_KEY_PASSWORD=YourSecureKeyPassword
```

### C. Build Android App Bundle (AAB)
To generate the `.aab` file required by Google Play Console:

```bash
cd android
./gradlew bundleRelease
```

The signed production bundle will be generated at:
`android/app/build/outputs/bundle/release/app-release.aab`

---

## 3. Privacy Policy

- **Hosted URL**: `https://your-domain.com/privacy.html` (Local dev path: [public/privacy.html](file:///o:/Team-Connify-APP/barterly/public/privacy.html))
- **Markdown Document**: [PRIVACY_POLICY.md](file:///o:/Team-Connify-APP/barterly/PRIVACY_POLICY.md)

---

## 4. Google Play Console — Data Safety Form Checklist

Use the exact answers below when filling out the **Data Safety** section in Google Play Console:

### Section 1: Data Collection and Security
- **Does your app collect or share any of the required user data types?**  
  $\rightarrow$ **Yes**
- **Is all of the user data collected by your app encrypted in transit?**  
  $\rightarrow$ **Yes** (All traffic uses HTTPS / TLS encryption)
- **Do you provide a way for users to request that their data be deleted?**  
  $\rightarrow$ **Yes** (Users can request full profile and token deletion via in-app request or email)

---

### Section 2: Data Types & Usage Breakdown

| Data Category | Specific Data Type | Collected? | Shared? | Purpose | Required / Optional |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Personal Info** | **Name** | Yes | No | Account management, User-to-user trade identification | Required |
| **Personal Info** | **Email Address** | Yes | No | Account authentication, account security | Required |
| **Location** | **Approximate Location** (Neighborhood / Zip) | Yes | No | App functionality (Matching local neighbors for bartering) | Required |
| **App Info & Performance** | **Device Identifiers** (FCM Token) | Yes | No | Push notifications (Trade proposal & session alerts) | Required |
| **Messages & User Content** | **Trade History & Reviews** | Yes | No | App functionality (Reputation score, no-show rate calculation) | Required |

---

### Section 3: Data Handling Declarations
- **Data Sales**: Barterly **does not sell** user data to any third party.
- **Advertising / Tracking**: Data is **not used** for cross-app tracking or third-party advertising.
- **Security Protections**: User passwords and authentication tokens are managed by Firebase Auth; backend database communication is TLS-encrypted.

---

## 5. Pre-Submission Checklist Summary

- [x] Package Name updated to `com.barterly.app` in `capacitor.config.json` & `build.gradle`
- [x] High-resolution 512x512 Store Icon generated (`barterly_playstore_icon.png`)
- [x] Release Signing Configuration added to `android/app/build.gradle`
- [x] Privacy Policy published at [PRIVACY_POLICY.md](file:///o:/Team-Connify-APP/barterly/PRIVACY_POLICY.md) and [public/privacy.html](file:///o:/Team-Connify-APP/barterly/public/privacy.html)
- [x] Google Play Data Safety Form checklist completed
- [x] E2E backend integration & dispute integrity test suite passing
