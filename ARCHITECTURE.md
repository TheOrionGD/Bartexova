# System Architecture — Bartexova

## 1. Architecture Style
Bartexova follows a **client-server modular monolith** architecture with a React 19 SPA/Capacitor mobile client communicating over REST (Fastify 5) and WebSockets (Socket.io 4) with a Node.js backend backed by MongoDB (or `MemoryCollection` in-memory fallback).

```mermaid
flowchart TB
    classDef client fill:#F8F6F0,stroke:#C0C0C0,stroke-width:2px,color:#414A4C
    classDef server fill:#414A4C,stroke:#D4AF77,stroke-width:2px,color:#F8F6F0
    classDef data fill:#E5E4E2,stroke:#C9A227,stroke-width:2px,color:#414A4C

    subgraph Client["Web & Android Client (React 19 + Capacitor 7)"]
        UI["Pages & Components (src/)"]:::client
        Store["Zustand Store (useStore.js)"]:::client
        Services["API, Socket, Firebase, NativeUX"]:::client
    end

    subgraph Backend["Fastify 5 API Server (backend/server.js)"]
        Auth["Auth Middleware (verifyAuthToken)"]:::server
        Routes["REST Endpoints (/api/*)"]:::server
        Socket["Socket.io Handler (socketHandler.js)"]:::server
        Engines["Matching, Valuation, Entanglement, Optimizer, SafeZones"]:::server
    end

    subgraph Persistence["Data & External Services"]
        DB["MongoDB / MemoryCollection (db.js)"]:::data
        Firebase["Firebase Auth & FCM"]:::data
        Email["Resend / Brevo / SendGrid / SMTP"]:::data
    end

    UI --> Store --> Services
    Services -->|HTTP/JSON + Bearer| Auth --> Routes
    Services -->|WebSocket| Socket
    Routes --> Engines
    Routes --> DB
    Socket --> DB
    Auth --> Firebase
    Routes --> Email
```

## 2. Major Components
- **Frontend (`src/`):** Pages (`LandingPage`, `AuthPage`, `BrowsePage`, `MatchesPage`, `TradesPage`, `ProfilePage`), Zustand store (`useStore.js`), and Capacitor native bridges (`location.js`, `nativeUX.js`, `notifications.js`).
- **Backend (`backend/`):** Fastify server (`server.js`), Zod validation (`schemas.js`), Firebase Admin auth (`authMiddleware.js`), Socket.io rooms (`socketHandler.js`), and domain engines (`matchingEngine.js`, `skillValuationEngine.js`, `skillEntanglementEngine.js`, `masterTradeOptimizer.js`, `safeZones.js`, `coursesData.js`).
- **Persistence (`backend/db.js`):** Connects to `MONGODB_URI` or falls back to `MemoryCollection` for zero-config local execution.
