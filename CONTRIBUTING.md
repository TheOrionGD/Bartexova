# Contributing to Bartexova

Thank you for your interest in contributing to **Bartexova**!

## Prerequisites
- Node.js v18+ and `npm`
- Optional: MongoDB (falls back to `MemoryCollection` if `MONGODB_URI` is unset)
- Optional: Android Studio & JDK for Capacitor Android builds

## Local Setup
1. Fork and clone `https://github.com/TheOrionGD/Bartexova.git`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` (or `backend/.env`) and configure any optional keys.
4. Start the development environment:
   ```bash
   npm run dev:all
   ```

## Verification Commands (from `package.json`)
- **Linting:** `npm run lint` (`eslint .`)
- **Production Build:** `npm run build` (`vite build`)
- **API Tests:** `npm run test:api` (`node backend/testApi.js`)
- **E2E Tests:** `npm run test:e2e` (`node backend/testEndToEnd.js`)
- **E2E Phase 2:** `npm run test:e2e:phase2` (`node backend/testEndToEndPhase2.js`)

## Pull Request Workflow
1. Create a feature branch from `main`.
2. Keep changes focused and ensure `npm run lint` and `npm run build` pass.
3. Submit a Pull Request with a clear description of the change and verification steps.
