# Technology Stack — Bartexova

All versions below are verified from `package.json` and `capacitor.config.json`.

## 1. Frontend
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| React | `^19.0.0` | UI component framework |
| React DOM | `^19.0.0` | DOM rendering |
| Vite | `^6.1.0` | Dev server (`:5173`) and bundler (`dist/`) |
| Tailwind CSS | `^3.4.17` | Utility-first CSS framework |
| Zustand | `^5.0.3` | Global state management (`src/store/useStore.js`) |
| Three.js | `^0.185.1` | 3D particle canvas (`CinematicParticleCanvas.jsx`) |
| Lucide React | `^0.475.0` | Icon library |
| Canvas Confetti | `^1.9.4` | Reward celebration animations |
| Socket.io-client | `^4.8.1` | Real-time trade chat client |
| Firebase | `^11.3.0` | Client-side Google/Email authentication |

## 2. Mobile Runtime (Capacitor 7)
- `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` (`^7.0.0`)
- `@capacitor/app` (`^7.0.0`), `@capacitor/geolocation` (`^7.1.8`), `@capacitor/haptics` (`^8.0.2`), `@capacitor/keyboard` (`^8.0.5`), `@capacitor/push-notifications` (`^7.0.0`), `@capacitor/status-bar` (`^8.0.3`), `@capacitor-firebase/authentication` (`^8.3.0`)

## 3. Backend & Database
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Node.js (ESM) | v18+ | Server runtime |
| Fastify | `^5.2.1` | REST API server (`backend/server.js`, `:4000`) |
| `@fastify/cors` | `^10.0.2` | Cross-origin resource sharing |
| Socket.io | `^4.8.1` | Real-time WebSocket rooms (`backend/socketHandler.js`) |
| MongoDB Driver | `^6.13.0` | Database persistence + `MemoryCollection` fallback |
| Zod | `^3.24.2` | Schema validation (`backend/schemas.js`) |
| Firebase Admin | `^13.10.0` | Server-side ID token verification & FCM |
| Nodemailer | `^9.0.3` | SMTP email delivery |
| Dotenv | `^16.4.7` | Environment variable loading |

## 4. Development & Tooling
- `eslint` (`^9.39.5`), `@eslint/js` (`^10.0.1`), `eslint-plugin-react-hooks` (`^5.1.0`), `eslint-plugin-react-refresh` (`^0.4.19`)
- `concurrently` (`^10.0.4`), `autoprefixer` (`^10.4.20`), `postcss` (`^8.5.2`)
