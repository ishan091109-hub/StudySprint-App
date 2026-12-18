# StudySprint

> *"Learning is a practice. Make every hour count."*

**StudySprint** (*The Study Atelier*) is a student-focused study tracking, planning, and self-reflection web application. Built as a calm, structured workspace in the browser, it helps students record daily study sessions, monitor subject balance and confidence, track daily study streaks, stay on pace with weekly hour targets, and spot neglected topics before exam time.

---

## Table of Contents

1. [Problem & Purpose](#problem--purpose)
2. [Application Features](#application-features)
3. [Design & Visual Identity](#design--visual-identity)
4. [Technology Stack & Dependencies](#technology-stack--dependencies)
5. [Getting Started](#getting-started)
6. [Data Persistence, Backup & Privacy](#data-persistence-backup--privacy)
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
- **Dynamic study streaks and Smart Alerts** calculated directly from the student's actual session history.

---

## Application Features

### Core Features (F1 – F6)

- **F1 — Add a Study Session (`Study Log`)**: Validated form for local Date, Subject (`Physics`, `Chemistry`, `Mathematics`, `English`, `Physical Education`, or `Other` with custom subject naming), Minutes studied (with quick presets), and Confidence rating (`1`–`5`). Includes inline validation errors (rejecting blank fields, zero/negative durations, impossible dates, and future dates), duplicate-submission guards, and confirmation feedback.
- **F2 — Saved History (`Study History`)**: Displays all saved sessions sorted newest-first with readable dates, formatted durations, confidence ratings, and a clear empty state. Persists across page refreshes and browser restarts via `localStorage`.
- **F3 — Edit & Delete**: Edit any existing session from Overview or Study History via a prefilled, validated modal, or delete entries with an accessible confirmation dialog. All dashboard totals, charts, study streaks, weakest subject indicators, insights, and smart alerts recalculate immediately.
- **F4 — Combined Filter & Search**: Filter study history simultaneously by Subject (including custom subjects), inclusive Start Date, inclusive End Date, and Text Search, with a one-click **Clear Filters** button and no-results state. Filtered totals remain strictly separated from overall rolling 7-day dashboard statistics.
- **F5 — Weekly Goal & Dashboard (`Overview`)**: Configurable rolling 7-day weekly study-hours target (editable inline on Overview or in Settings). Displays rolling 7-day total hours, weekly target, remaining hours (or surplus), recorded session count, responsive Bar/Donut subject allocation chart, weakest subject indicator (lowest 7-day average confidence), and visually capped 100% progress bar preserving exact calculated percentages.
- **F6 — Smart Alerts**: Data-driven alerts recalculated on every session or goal change:
  - *Subject Inactivity*: Computes exact calendar days since each studied subject's most recent session and alerts when a subject has gone 3+ days without study, displaying the actual last study date. Unstarted core subjects are surfaced separately without fabricating past dates.
  - *Weekly Target Pacing*: Displays exact remaining hours needed to reach the rolling 7-day target, or a completion message when achieved or exceeded.
  - *Low-Confidence Signal*: Highlights subjects averaging `<= 2.5 / 5.0` confidence over the rolling 7-day window.

### Study Streaks (`StudyStreakCard`)

- **Current Consecutive Streak**: Counts consecutive local calendar days ending today (`todayISO`) on which at least one valid study session was logged. Missing days break the streak.
- **Longest Consecutive Streak**: Computes the highest consecutive study-day run across the complete available non-future study history.
- **Last 7 Days Activity Indicator**: Displays the rolling 7 local calendar days, marking active study days vs. open/missed days along with per-day session counts and total study duration tooltips. Multiple sessions on the same local date count as one active study day, and future dates are excluded.
- **Dynamic Recalculation & Empty State**: Recalculates immediately whenever sessions are added, edited, deleted, imported, or reset. Empty history displays `0` days for both streaks alongside a prompt to log the first session.

### Insights, Data Backup & Responsive Workspace

- **Study Insights (`Study Insights`)**: Editorial research report featuring a 7-day daily consistency bar chart, subject confidence matrix, and five numbered data-backed observations (Subject Distribution, Neglected Subject Identification, Confidence Analysis, Weekly Consistency, and Study-Time Recommendations).
- **JSON Data Backup & Restore (`Settings`)**:
  - **JSON Export**: Downloads a schema-versioned (`schemaVersion: 1`) `.json` backup file containing stored sessions, weekly goal hours, and display preferences.
  - **JSON Import**: Reads and validates uploaded `.json` backup files (enforcing a 5 MB size cap and per-record validation), displaying a detailed preview of valid sessions, rejected entries, custom subjects, and settings conflicts before applying changes.
  - **Merge Mode with Duplicate Detection**: Safely combines imported sessions with existing workspace records while detecting and skipping duplicate IDs both within the backup file and against existing sessions.
  - **Replace Mode**: Replaces the current workspace session ledger (with explicit confirmation and temporary rollback protection during atomic commit) to restore a backup snapshot.
- **Demo Data Controls**: Seeds clearly labeled `DEMO DATA` entries anchored to relative local dates on first launch, with options in Settings to reload demo data, remove demo records while keeping personal entries, or reset the workspace to empty.
- **Responsive Interface**: Adapts across mobile and desktop viewports with a persistent desktop sidebar, compact mobile top bar, and 5-section mobile bottom navigation bar, plus Light (*Warm Archival*) and Dark (*Dark Atelier*) themes.

---

## Design & Visual Identity

StudySprint uses an **Editorial Brutalism / Research Lab** visual language inspired by academic print ledgers and studio notebooks:

- **Palette (*Warm Archival* Default)**: Ivory paper canvas (`#EAE6DC` background, `#F4F1E9` card surfaces), burnt-orange primary accents (`#D66C42`), ink-black typography (`#20221E`), muted stone annotations (`#5C5C54`), sage status accents (`#89917D`), and crisp hairline borders (`#C9C3B6`). Includes an optional **Dark Atelier** theme (`#1B1D19` / `#232620` surfaces, `#F2EFE7` ink, `#E27A50` accents).
- **Typography**: `Playfair Display` for editorial titles and display metrics, `DM Sans` for body copy and form controls, and `IBM Plex Mono` (`tabular-nums`) for dates, durations, and analytical figures.
- **Layout**: Asymmetric 12-column desktop dashboard grids, hairline-divided metric panels, keyboard-accessible focus rings, `prefers-reduced-motion` support, and single-column stacked cards on mobile screens.

---

## Technology Stack & Dependencies

### Active Application Stack

These packages from `package.json` are actively imported in `src/` or `vite.config.ts`:

| Category | Package / Technology | Role in Application |
| :--- | :--- | :--- |
| **UI & State** | `react` (`^19.0.1`), `react-dom` (`^19.0.1`) | Client-side React 19 UI components and state hooks |
| **Language & Types** | `typescript` (`^7.0.2`), `@types/react`, `@types/react-dom`, `@types/node` | Static TypeScript checking (`npm run lint`) |
| **Build & Dev Server** | `vite` (`^8.3.0`), `@vitejs/plugin-react` (`^6.1.1`) | Local Vite dev server and static production bundler |
| **Styling** | `tailwindcss` (`^4.3.3`), `@tailwindcss/vite` (`^4.3.3`), `autoprefixer` | Utility-first styling and CSS variable theme tokens |
| **Data Visualization** | `recharts` (`^3.11.3`) | Responsive Bar/Donut subject charts and 7-day consistency chart |
| **Icons** | `lucide-react` (`^0.546.0`) | Interface icons across navigation, forms, streak card, and dialogs |
| **Typography** | Google Fonts | `Playfair Display`, `DM Sans`, and `IBM Plex Mono` loaded in `index.html` |
| **Browser APIs** | Web Platform APIs | `localStorage`, local `Date` calendar math, `FileReader`, and `Blob` export |

### Non-Runtime Packages Present in `package.json`

`package.json` also includes packages retained from the project template (`@google/genai`, `express`, `dotenv`, `motion`, `@types/express`, `esbuild`, `tsx`). None of these packages are imported in `src/` or required at runtime by StudySprint.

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

# 3. Start the local development server on http://localhost:3000
npm run dev
```

### Additional Scripts

```bash
# Type-check the codebase with TypeScript
npm run lint

# Build the static production bundle into dist/
npm run build

# Preview the built production bundle locally
npm run preview
```

No environment variables, API keys, external databases, or authentication accounts are required to run StudySprint locally.

---

## Data Persistence, Backup & Privacy

### Browser LocalStorage Keys

All data is stored locally in the browser using three schema-versioned `localStorage` keys:

| Key | Purpose |
| :--- | :--- |
| `studysprint:v1:sessions` | Versioned JSON record containing saved `StudySession` items (`id`, `date`, `subject`, `minutes`, `confidence`, `createdAt`, `updatedAt`, `isDemo`). |
| `studysprint:v1:goal` | Persists the numeric `weeklyGoalHours` target and update timestamp independently of session history. |
| `studysprint:v1:preferences` | Persists UI preferences (`theme`: `'light' \| 'dark'`, `chartView`: `'bar' \| 'donut'`). |

### JSON Export & Import Modes

- **Export**: Generates a portable JSON snapshot of sessions, weekly goal, and preferences via **Settings → Export & Restore**.
- **Import — Merge Mode**: Parses and validates the backup file, detects duplicate session IDs (both internal to the file and already present in your workspace), skips duplicates, and appends new valid sessions while letting you choose how to resolve conflicting goal or appearance preferences.
- **Import — Replace Mode**: Replaces existing workspace sessions with the validated backup snapshot after confirmation, using a temporary rollback backup during the write.

### Privacy & Limitations

- Core study tracking requires **no user accounts, login screens, or remote servers**.
- Because records live in browser `localStorage`, data stays on your local browser profile: it is **not encrypted** at rest and **does not automatically sync** across browsers or devices. Use JSON export/import to transfer or archive your records.

---

## Project Structure

```text
├── index.html                        # Entry HTML, metadata, and Google Fonts links
├── metadata.json                     # Application name and description metadata
├── package.json                      # Dependencies and npm scripts
├── tsconfig.json                     # TypeScript compiler configuration
├── vite.config.ts                    # Vite 8 + React + Tailwind CSS v4 configuration
└── src/
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Root state, memoized metrics/streaks/alerts, and LocalStorage sync
    ├── index.css                     # Tailwind v4 theme tokens, light/dark surface variables, reduced motion
    ├── types/
    │   └── study.ts                  # Models for sessions, StudyStreakDay, StudyStreakSummary, metrics, alerts, backups
    ├── utils/
    │   ├── alerts.ts                 # Dynamic Smart Alerts (3+ day inactivity, weekly pacing, low confidence)
    │   ├── backup.ts                 # JSON export, backup validation preview, and Merge/Replace restore logic
    │   ├── calculations.ts           # Rolling 7-day metrics, subject stats, filters, and calculateStudyStreaks
    │   ├── dateUtils.ts              # Local-date-safe YYYY-MM-DD arithmetic and rolling 7-day window helpers
    │   ├── demoData.ts               # Relative-dated fictional DEMO DATA generator
    │   ├── insights.ts               # Data-driven Study Insights report and recommendations
    │   ├── storage.ts                # Versioned LocalStorage read/write helpers and atomic rollback commit
    │   └── validation.ts             # Input validation for study sessions and weekly goals
    ├── components/
    │   ├── AnimatedNumber.tsx        # Tabular numeric counter honoring reduced-motion preferences
    │   ├── BackupRestorePanel.tsx    # JSON export, file validation preview, and Merge/Replace import UI
    │   ├── ConfirmDialog.tsx         # Accessible confirmation modal for delete, demo reset, and replace actions
    │   ├── DailyConsistencyChart.tsx # Recharts 7-day daily study duration bar chart
    │   ├── EditSessionModal.tsx      # Prefilled modal for editing saved sessions
    │   ├── Layout.tsx                # Persistent desktop sidebar and compact mobile top/bottom navigation
    │   ├── SessionForm.tsx           # Shared validated form for adding (F1) and editing (F3) sessions
    │   ├── StudyStreakCard.tsx       # Current streak, longest streak, and 7-day activity indicator card
    │   └── SubjectChart.tsx          # Responsive Recharts bar and donut subject allocation chart
    └── pages/
        ├── OverviewPage.tsx          # Main dashboard (Weekly Index, StudyStreakCard, SubjectChart, Alerts, Ledger)
        ├── StudyLogPage.tsx          # Dedicated session logging view with live weekly context panel
        ├── StudyHistoryPage.tsx      # Searchable and filterable ledger (desktop table & mobile cards)
        ├── StudyInsightsPage.tsx     # Analytics report, consistency chart, and subject confidence matrix
        └── SettingsPage.tsx          # Weekly goal, Light/Dark theme, BackupRestorePanel, and demo/reset controls
```

---

## Deployment

StudySprint compiles into a static client-side bundle in `dist/` via:

```bash
npm run build
```

You can deploy the generated `dist/` output to any static hosting provider (such as **Vercel**, **Netlify**, **GitHub Pages**, or **Cloudflare Pages**) using:

- **Build command**: `npm run build`
- **Output directory**: `dist`

Verify the deployed site in your chosen hosting environment after publishing; no live deployment URL is claimed in this repository.

---

## Screenshots

> **Note**: No screenshot image files are currently uploaded in this repository. All entries below are **placeholders** to be replaced once screenshots are captured and added under `docs/screenshots/`:

| Section | Placeholder Path | What to Capture |
| :--- | :--- | :--- |
| **Overview Dashboard** | `[Placeholder: docs/screenshots/overview-dashboard.png]` | Weekly Study Index, Weakest Subject card, Subject Allocation chart, Smart Alerts, and Recent Ledger. |
| **Study Streaks** | `[Placeholder: docs/screenshots/study-streaks.png]` | Study Streak card displaying Current Streak, Longest Streak, and Last 7 Calendar Days activity indicator. |
| **Study History** | `[Placeholder: docs/screenshots/study-history.png]` | Combined subject, date-range, and search filters with edit/delete controls and filtered totals. |
| **Study Insights** | `[Placeholder: docs/screenshots/study-insights.png]` | 7-day daily consistency chart, subject confidence matrix, and numbered research observations. |
| **Mobile Interface** | `[Placeholder: docs/screenshots/mobile-interface.png]` | Responsive mobile layout (`360px`–`390px`), compact sticky top header, and 5-item bottom navigation bar. |

---

## Credits

- **AI Development Tools**: Google AI Studio Build was used to assist with application architecture, React/TypeScript implementation, UI styling, and documentation.
- **Open-Source Libraries & Typography**:
  - [React](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
  - [Vite](https://vite.dev/)
  - [Tailwind CSS](https://tailwindcss.com/)
  - [Recharts](https://recharts.org/)
  - [Lucide React](https://lucide.dev/)
  - [Google Fonts](https://fonts.google.com/) (`Playfair Display`, `DM Sans`, `IBM Plex Mono`)
