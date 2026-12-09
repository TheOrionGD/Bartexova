# Design Specification — Bartexova

*(Consolidated with `docs/DESIGN.md` and `tailwind.config.js`)*

## 1. Design Philosophy
Bartexova uses a **Safety Core** design language pairing high-contrast dark surfaces in the web application (`tailwind.config.js`) with crisp Material-inspired surface tokens (`docs/DESIGN.md`) for mobile clarity, trust signaling, and accessible typography.

## 2. Color Palette
### Tailwind Web Theme (`tailwind.config.js`)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `background` | `#050a15` | Primary dark canvas |
| `surface` | `#0f172a` | Card & panel base |
| `surface-dim` / `container` | `#1e293b` | Secondary containers |
| `surface-high` | `#334155` | Elevated surfaces |
| `on-surface` | `#f8fafc` | Primary light text |
| `primary` | `#b60100` | Primary action & brand accent |
| `primary-container` | `#e50000` | Active primary container |
| `secondary` | `#5e604d` | Secondary muted accent |
| `tertiary` | `#0051c6` | Informational / link accent |

## 3. Typography (`tailwind.config.js` & `docs/DESIGN.md`)
- **Headlines:** `Plus Jakarta Sans`, `sans-serif` (`headline-lg`: 32px / 700, `headline-md`: 24px)
- **Body:** `Work Sans`, `sans-serif`
- **Labels:** `Space Grotesk`, `sans-serif`

## 4. Layout, Radii & Components
- **Border Radii:** `card`: `0.75rem`, `btn`: `0.5rem`, `container`: `1rem`
- **Core Components (`src/components/`):**
  - `Navbar.jsx`, `SplashScreen.jsx`, `PathwaySelector.jsx`
  - `TradeCard.jsx`, `ReviewModal.jsx` (2-step safety + endorsement), `CalendarView.jsx`
  - `SkillBadge.jsx`, `RewardAnimation.jsx`, `CinematicParticleCanvas.jsx` (Three.js)
  - `SkillLearnPlatforms.jsx`, `SkillLearnAIStory.jsx`
