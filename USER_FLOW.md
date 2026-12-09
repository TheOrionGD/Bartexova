# User and System Workflows — Bartexova

## 1. End-to-End User Flow

```mermaid
flowchart TD
    classDef step fill:#F8F6F0,stroke:#C0C0C0,stroke-width:2px,color:#414A4C
    classDef action fill:#414A4C,stroke:#D4AF77,stroke-width:2px,color:#F8F6F0

    Start["LandingPage.jsx (3D Particle Canvas)"]:::step --> Auth["AuthPage.jsx (Google OAuth / Email OTP)"]:::step
    Auth --> Sync["POST /api/auth/sync"]:::action
    Sync --> Profile["ProfilePage.jsx (Set Neighborhood, Skills Offered/Wanted)"]:::step
    Profile --> Pathways{"Choose Pathway"}:::action

    Pathways -->|Pathway 1: Skill Trade| Browse["BrowsePage.jsx / MatchesPage.jsx"]:::step
    Browse --> Propose["Propose Trade (POST /api/trades)"]:::action
    Propose --> Chat["TradesPage.jsx (Socket.io Chat + Safe Zone + .ics)"]:::step
    Chat --> Review["ReviewModal.jsx (2-Step Audit + Time Credits)"]:::step

    Pathways -->|Pathway 2: Online Platforms| Courses["SkillLearnPlatforms.jsx (Filter & Bookmark)"]:::step
    Pathways -->|Pathway 3: AI Story Tutor| Story["SkillLearnAIStory.jsx (Quests, Quizzes, XP)"]:::step
```

## 2. Key Workflows
- **Onboarding:** User authenticates via Firebase or Email OTP, syncs profile, and defines `skillsOffered` and `skillsWanted`.
- **Trade Execution:** User discovers a 2-way match, proposes a trade, chats in real time, selects a neighborhood safe zone, exports `.ics` calendar invite, completes the session, and submits a 2-step review.
- **Self-Paced Learning:** User bookmarks curated courses (Pathway 2) or completes branching AI story quests (Pathway 3).
