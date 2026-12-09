# Database Schema — Bartexova

## 1. Database Engine
- **Primary:** MongoDB (`mongodb` driver `^6.13.0`, configured via `MONGODB_URI` and `DB_NAME`, defaulting to `mongodb://localhost:27017/bartexova`).
- **Fallback:** `MemoryCollection` in `backend/db.js` (in-memory store supporting `find`, `findOne`, `insertOne`, `updateOne`, `findOneAndUpdate`, `countDocuments`).

## 2. Collections & Schemas

### `users` (validated by `userProfileSchema` / `userUpdateSchema` in `backend/schemas.js`)
| Field | Type | Default / Required | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` / `string` | Auto | Primary identifier |
| `firebaseUid` | `string` | Required | Firebase Auth UID |
| `name` | `string` | Required | Display name |
| `email` | `string` | Required | Email (disposable domains blocked) |
| `neighborhood` | `string` | Required | User neighborhood |
| `bio` | `string` | `""` | Profile biography |
| `skillsOffered` | `Skill[]` | `[]` | `{ title, category, portfolioUrl?, demoClipUrl? }` |
| `skillsWanted` | `Skill[]` | `[]` | `{ title, category, portfolioUrl?, demoClipUrl? }` |
| `latitude` / `longitude` | `number?` | `null` | GPS coordinates |
| `isAndroidDevice` | `boolean?` | `null` | Native Android flag |
| `fcmToken` | `string?` | `null` | Firebase Cloud Messaging token |
| `timeCredits` | `number` | `2.0` | Time-Banking credit balance |
| `creditLedger` | `any[]` | `[]` | Credit transaction history |
| `peerBadges` | `string[]` | `[]` | Earned peer badges |
| `savedCourses` | `string[]` | `[]` | Bookmarked Pathway 2 course IDs |
| `storyProgress` | `any` | Optional | Pathway 3 AI story progress |
| `blockedUsers` | `string[]` | `[]` | Blocked user IDs |

### `trades`, `sessions`, `reviews`, `messages`, `reports`
- **`trades`:** Stores trade proposals between `userA` and `userB`, offered/wanted skills, and status.
- **`sessions`:** Stores scheduled trade sessions, timestamps, safe-zone details, and dispute status.
- **`reviews`:** Stores 2-step post-trade feedback (private safety audit + public skill endorsement) and visibility flags.
- **`messages`:** Stores real-time Socket.io chat messages (`tradeId`, `senderId`, `senderName`, `text`, `createdAt`).
- **`reports`:** Stores user safety reports submitted via `POST /api/users/:id/report`.
