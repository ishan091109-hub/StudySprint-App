# StudySprint

> *"Learning is a practice. Make every hour count."*

**StudySprint** (*The Study Atelier*) is a student-focused study tracking, planning, and self-reflection web application. Built as a calm, structured workspace in the browser, it helps students record daily study sessions, monitor subject balance and confidence, track daily study streaks, stay on pace with weekly hour targets, and spot neglected topics before exam time.

---

## Table of Contents

1. [Problem & Purpose](#problem--purpose)
2. [Features](#features)
3. [Design & Visual Identity](#design--visual-identity)
4. [Technology Stack](#technology-stack)
5. [Getting Started](#getting-started)
6. [Data & Privacy](#data--privacy)
7. [Project Structure](#project-structure)
8. [Deployment](#deployment)
9. [Screenshots](#screenshots)
10. [Credits](#credits)

---

## Problem & Purpose

Students often track study time inconsistently, spend extra hours on comfortable subjects while neglecting weaker ones, and struggle to turn raw study logs into clear revision decisions. Many existing tools either feel cluttered, require account sign-ups before logging a single session, or hide confidence gaps behind simple time totals.

StudySprint addresses this by offering a distraction-free study ledger that combines:

- **Validated daily logging** with local calendar dates, durations, and 1–5 confidence ratings.
- **Rolling 7-day progress tracking** (today plus the previous six local calendar days) so momentum is measured continuously rather than resetting abruptly every Monday.
- **Confidence-weighted prioritization** to surface the subject with the lowest recent confidence alongside time distribution charts.
- **Dynamic reminders and study streaks** calculated directly from the student's actual session history.

---

## Features

| Area | Capabilities |
| :--- | :--- |
| **Study Session Logging** | Record sessions with local date, subject (`Physics`, `Chemistry`, `Mathematics`, `English`, `Physical Education`, or custom subject names via `Other`), duration in minutes (with quick presets), and confidence rating (`1`–`5`). Rejects blank inputs, non-positive durations, impossible calendar dates, and future dates. |
| **Study History (Edit & Delete)** | View all saved sessions sorted newest-first with formatted dates, durations, and confidence levels. Edit any session in a validated modal or delete entries with confirmation; all dashboard metrics, streaks, insights, and alerts update immediately. |
| **Search & Filtering** | Filter the study ledger simultaneously by subject, inclusive start date, inclusive end date, and text search, with a one-click filter reset and separate filtered totals that never distort overall 7-day statistics. |
| **Weekly Goals & Progress** | Set and adjust a rolling 7-day weekly study-hour target (inline on Overview or in Settings). Track completed hours, progress percentage, remaining hours or surplus, and recent session counts. |
| **Statistics, Charts & Insights** | Switch between horizontal bar and donut subject-allocation charts, review a 7-day daily consistency bar chart, inspect a subject confidence matrix, and read numbered observations with evidence in Study Insights. |
| **Dynamic Reminders & Recommendations** | Receive data-driven Smart Alerts when a studied subject has been inactive for 3+ calendar days, when weekly study hours fall short of or meet the goal, or when a subject averages low confidence (`<= 2.5 / 5.0`), paired with tailored study-time recommendations. |
| **Study Streaks & 7-Day Activity** | View **Current Streak** (consecutive local calendar days ending today) and **Longest Streak** across complete study history, alongside a **Last 7 Calendar Days** activity strip showing active vs. open/missed days. Multiple sessions on one day count as one active day; missing days break streaks; future dates are excluded; empty history shows zero streaks with a prompt to log a session. |
| **LocalStorage Persistence** | Sessions, weekly goals, and UI preferences persist automatically across refreshes and browser restarts in `localStorage`. Includes clearly labeled `DEMO DATA` management (load sample records, clear demo records only, or reset workspace to empty). |
| **JSON Export & Import** | Export a structured JSON backup of sessions, weekly goal, and preferences. Import backups with file validation preview, duplicate detection, settings-conflict choices, and either **Merge** (combine safely) or **Replace** (restore workspace) modes. |
| **Responsive Interface** | Adapts cleanly across mobile and desktop viewports with a persistent desktop sidebar, compact mobile header, and 5-section mobile bottom navigation bar, plus Light (*Warm Archival*) and Dark (*Dark Atelier*) themes. |

---

## Design & Visual Identity

StudySprint uses an **Editorial Brutalism / Research Lab** aesthetic inspired by academic print ledgers and minimalist studio notebooks:

- **Color Palette (Warm Archival Default)**:
  - **Ivory Paper Canvas**: `#EAE6DC` background and `#F4F1E9` card surfaces for comfortable long-form reading.
  - **Burnt-Orange Accent**: `#D66C42` for primary calls to action, active streak highlights, and progress bars.
  - **Ink-Black Typography**: `#20221E` primary text paired with `#5C5C54` muted annotations, `#89917D` sage status accents, and `#C9C3B6` hairline rules.
  - **Optional Dark Mode (*Dark Atelier*)**: `#1B1D19` / `#232620` dark surfaces with `#F2EFE7` ink and `#E27A50` terracotta accents.
- **Typography**: `Playfair Display` for editorial headings and headline numbers, `DM Sans` for body copy and controls, and `IBM Plex Mono` (`tabular-nums`) for dates, durations, and analytical indices.
- **Layout**: Asymmetric 12-column desktop grids, sharp hairline-bordered panels, accessible keyboard focus states, `prefers-reduced-motion` support, and single-column stacked cards with touch-friendly controls on mobile screens.

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React 19 + TypeScript | Component architecture and static type safety |
| **Build Tool** | Vite 8 (`@vitejs/plugin-react`) | Fast development server and static production bundling |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) | Utility styling and CSS custom-property theme tokens |
| **Charts** | Recharts | Responsive subject-allocation bar/donut charts and 7-day consistency chart |
| **Icons** | Lucide React | Crisp, consistent interface icons |
| **Typography** | Google Fonts | `Playfair Display`, `DM Sans`, and `IBM Plex Mono` |
| **Persistence & I/O** | Browser Web APIs | `localStorage` persistence, `Date` local calendar arithmetic, `FileReader` & `Blob` JSON backup/restore |

---

## Getting Started

### Prerequisites

- **Node.js** (v20 or newer recommended)
- **npm**

### Local Installation & Development

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd <repository-folder>

# 2. Install dependencies
npm install

# 3. Start the local development server (runs on http://localhost:3000)
npm run dev
```

### Additional Scripts

```bash
# Type-check the TypeScript codebase
npm run lint

# Build the static production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

No environment variables, API keys, or external backend services are required to run StudySprint locally.

---

## Data & Privacy

- **Browser-Local Storage**: All study sessions, goals, and display preferences are stored locally in your browser via `localStorage` under three schema-versioned keys:
  - `studysprint:v1:sessions` — recorded study sessions (including demo vs. user entry flags)
  - `studysprint:v1:goal` — rolling 7-day weekly study-hour target
  - `studysprint:v1:preferences` — theme (`light` / `dark`) and preferred chart view (`bar` / `donut`)
- **No Accounts Required**: Core study tracking, analytics, streaks, alerts, and JSON backup/restore operate entirely on the client without sign-ups, logins, or remote databases.
- **Storage Boundaries**: Because data resides in your current browser's `localStorage`, records are not encrypted at rest and do not automatically sync across different browsers or devices. Use **Settings → Export & Restore** to download a JSON backup whenever you want to archive your history or move it to another device.

---

## Project Structure

```text
├── index.html                        # HTML entry point, meta tags, and Google Fonts
├── metadata.json                     # App name and description metadata
├── package.json                      # Project scripts and dependencies
├── tsconfig.json                     # TypeScript compiler configuration
├── vite.config.ts                    # Vite 8 + React + Tailwind v4 configuration
└── src/
    ├── main.tsx                      # React application mount
    ├── App.tsx                       # Root state, streak/metric memoization, and LocalStorage sync
    ├── index.css                     # Tailwind v4 theme variables, light/dark palettes, reduced motion
    ├── types/
    │   └── study.ts                  # TypeScript interfaces for sessions, streaks, metrics, alerts, backups
    ├── utils/
    │   ├── alerts.ts                 # Dynamic Smart Alerts engine (inactivity, goal pacing, confidence)
    │   ├── backup.ts                 # JSON backup serialization, validation, and Merge/Replace restore
    │   ├── calculations.ts           # Rolling 7-day metrics, subject stats, filters, and study streaks
    │   ├── dateUtils.ts              # Local YYYY-MM-DD calendar utilities (DST-safe day differences)
    │   ├── demoData.ts               # Relative-dated sample session generator marked as DEMO DATA
    │   ├── insights.ts               # Data-backed Study Insights report and recommendation engine
    │   ├── storage.ts                # Safe LocalStorage read/write helpers and atomic restore support
    │   └── validation.ts             # Input validation for session forms and weekly study goals
    ├── components/
    │   ├── AnimatedNumber.tsx        # Tabular numeric counter honoring reduced-motion settings
    │   ├── BackupRestorePanel.tsx    # JSON export, upload preview, and Merge/Replace import workflow
    │   ├── ConfirmDialog.tsx         # Accessible confirmation modal for destructive actions
    │   ├── DailyConsistencyChart.tsx # Recharts 7-day daily study time visualization
    │   ├── EditSessionModal.tsx      # Prefilled modal for editing existing study sessions
    │   ├── Layout.tsx                # Desktop sidebar navigation and mobile header/bottom bar
    │   ├── SessionForm.tsx           # Shared validated form for adding and editing sessions
    │   ├── StudyStreakCard.tsx       # Current streak, longest streak, and 7-day activity indicator
    │   └── SubjectChart.tsx          # Responsive Recharts bar and donut subject breakdown chart
    └── pages/
        ├── OverviewPage.tsx          # Main dashboard (Weekly Index, Study Streak, Charts, Alerts, Ledger)
        ├── StudyLogPage.tsx          # Dedicated session logging view with weekly context summary
        ├── StudyHistoryPage.tsx      # Searchable and filterable study ledger (table & mobile cards)
        ├── StudyInsightsPage.tsx     # Analytics report, consistency chart, and subject matrix
        └── SettingsPage.tsx          # Goal target, appearance settings, backup/restore, demo/reset tools
```

---

## Deployment

StudySprint builds into a static client-side bundle (`dist/`), so it can be deployed to any static web hosting provider once you run the production build:

```bash
npm run build
```

Upload or connect the repository to a static host such as **Vercel**, **Netlify**, **GitHub Pages**, or **Cloudflare Pages** with:

- **Build command**: `npm run build`
- **Output directory**: `dist`

*(Verify the built output in your target hosting environment before sharing the public link.)*

---

## Screenshots

Add screenshots captured from your running application in a `docs/screenshots/` folder before finalizing your repository submission:

| View | Planned Capture | Notes |
| :--- | :--- | :--- |
| **Overview Dashboard** | `[Add screenshot: Overview dashboard]` | Shows Weekly Study Index, Weakest Subject, Subject Chart, Smart Alerts, and Recent Ledger. |
| **Study Streaks** | `[Add screenshot: Study streaks]` | Shows Current Streak, Longest Streak, and the Last 7 Calendar Days activity strip. |
| **Study History** | `[Add screenshot: Study history]` | Shows multi-filter search bar (Subject, Date Range, Search), edit/delete actions, and filtered totals. |
| **Study Insights** | `[Add screenshot: Study insights]` | Shows the 7-day consistency chart, subject confidence matrix, and numbered observations. |
| **Mobile Interface** | `[Add screenshot: Mobile interface]` | Shows responsive mobile layout (`360px`–`390px`), compact header, and bottom navigation bar. |

---

## Credits

- **Built With AI Assistance**: Google AI Studio Build was used to assist with application architecture, TypeScript/React implementation, UI styling, and documentation.
- **Open-Source Libraries & Assets**:
  - [React](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
  - [Vite](https://vite.dev/)
  - [Tailwind CSS](https://tailwindcss.com/)
  - [Recharts](https://recharts.org/)
  - [Lucide React](https://lucide.dev/)
  - [Google Fonts](https://fonts.google.com/) (`Playfair Display`, `DM Sans`, `IBM Plex Mono`)
