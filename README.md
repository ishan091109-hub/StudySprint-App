# StudySprint — The Study Atelier

> *"Learning is a practice. Make every hour count."*

**StudySprint — The Study Atelier** is a browser-based study tracker, analytical research journal, and smart revision ledger built for **IAIB 2026**. Designed around an editorial-brutalist and Japanese-inspired typographic system, StudySprint turns daily study sessions into clear rolling seven-day analytics, confidence diagnostics, and date-aware revision alerts—with zero accounts, zero backend servers, and zero external API dependencies.

---

## 1. Problem Being Solved

Students frequently log hours inconsistently, over-invest in comfortable subjects, and lose sight of neglected topics until just before exams. Generic timers and spreadsheets either obscure confidence gaps or require cloud accounts and complex setup.

StudySprint solves this by combining:
- **Frictionless local session logging** with strict input validation (rejecting impossible/future dates, blank fields, and zero/negative durations).
- **Accurate rolling 7-day analytics** (today plus the previous six local calendar days) rather than rigid Monday–Sunday resets.
- **Confidence-weighted weakness detection** so students immediately see which subject needs active recall, not just which took the fewest minutes.
- **Dynamic, date-driven smart alerts** that surface subject inactivity (3+ calendar days since the last study date) and live weekly target pacing.
- **Research-journal Study Insights** that translate raw logs into numbered, evidence-backed observations and study-time recommendations.

---

## 2. Application Features

### Core Mandatory Features (F1 – F6)
- **F1 — Add a Study Session (`Study Log`)**: Validated form for local Date, Subject (`Physics`, `Chemistry`, `Mathematics`, `English`, `Physical Education`, or `Other` with optional custom subject naming), Minutes studied (with quick presets), and Confidence rating (1–5). Includes inline error states, duplicate-submission prevention, and confirmation feedback.
- **F2 — Saved History (`Study History`)**: Displays all saved sessions in newest-first order with readable dates, formatted durations, confidence ratings, and a clear empty state. Persists across page refreshes and browser restarts via LocalStorage.
- **F3 — Edit & Delete**: Edit any existing session from Overview or History via a prefilled modal validated with identical rules, or delete with an accessible confirmation dialog. All dashboard totals, charts, weakest subject indicators, insights, and smart alerts recalculate immediately.
- **F4 — Combined Filter & Search**: Simultaneously filter history by Subject (including custom subjects), inclusive Start Date, inclusive End Date, and Text Search, with a one-click Clear Filters button and no-results state. Filtered history totals are explicitly separated from overall rolling 7-day dashboard statistics.
- **F5 — Weekly Goal & Dashboard (`Overview`)**: Configurable positive weekly study-hours target (editable inline on Overview or in Settings). Displays rolling 7-day total hours, weekly target, remaining hours (or surplus), recorded session count, responsive Bar/Donut subject allocation chart, weakest subject indicator (lowest 7-day average confidence), and visually capped 100% progress bar preserving exact calculated percentages.
- **F6 — Smart Alerts**: Fully data-driven dynamic alerts recalculated on every change:
  - *Subject Inactivity*: Computes exact calendar days since each subject's most recent study date and alerts when a subject has gone 3+ days without study, displaying the actual date. Unstarted core subjects are tracked separately without fabricating past dates.
  - *Weekly Target Pacing*: Displays exact remaining hours needed to reach the rolling 7-day target, or a completion message when achieved/exceeded.
  - *Low-Confidence Signal*: Highlights subjects averaging `<= 2.5 / 5.0` confidence over the past 7 days.

### Differentiation Layer & Quality-of-Life
- **Study Insights (`Study Insights`)**: Editorial research report featuring a 7-day daily consistency bar chart, subject confidence matrix, and five numbered data-backed findings (Subject Distribution, Neglected Subject Identification, Confidence Analysis, Weekly Consistency, and Study-Time Recommendations).
- **Clearly Labeled Demo Data**: Seeds relative-dated fictional entries marked `DEMO DATA` on first launch so judges can evaluate every feature immediately, with one-click options in Settings to reload demo data, remove demo data while keeping personal records, export a JSON backup, or reset to an empty workspace.
- **Dual Editorial Surfaces**: Warm Archival default palette (`#EAE6DC`, `#F4F1E9`, `#20221E`, `#D66C42`, `#89917D`, `#C9C3B6`, `#262923`) plus an optional Dark Atelier mode in Settings.

---

## 3. Screenshots

*Add captured screenshots of the running application before publishing:*

- `docs/screenshots/overview-desktop.png` — Overview dashboard with Weekly Study Index, Subject Allocation chart, Weakest Subject indicator, and Smart Alerts
- `docs/screenshots/study-log.png` — Study Log entry form and live weekly standing panel
- `docs/screenshots/study-history.png` — Study History ledger with combined subject, date range, and text search filters
- `docs/screenshots/study-insights.png` — Study Insights research report and 7-day daily consistency chart
- `docs/screenshots/mobile-view.png` — Mobile responsive layout at 360px–390px viewport width

---

## 4. Technology Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with custom semantic editorial tokens
- **Data Visualization**: Recharts
- **Icons**: Lucide React
- **Typography**: Playfair Display, DM Sans, IBM Plex Mono (loaded via Google Fonts with system fallbacks)
- **Persistence**: Browser `localStorage` (versioned schema, zero backend or database required)

---

## 5. Project Structure

```text
├── index.html                        # Entry HTML, metadata, Google Fonts
├── metadata.json                     # Application identity metadata
├── package.json                      # Scripts and dependencies
├── src/
│   ├── main.tsx                      # React root mount
│   ├── App.tsx                       # Root state orchestration and LocalStorage sync
│   ├── index.css                     # Editorial color tokens, Tailwind v4 theme, dark mode, reduced-motion
│   ├── types/
│   │   └── study.ts                  # TypeScript models for sessions, metrics, alerts, insights, filters
│   ├── utils/
│   │   ├── dateUtils.ts              # Local-date-safe YYYY-MM-DD arithmetic, rolling 7-day window, DST-safe day diffs
│   │   ├── validation.ts             # Session & weekly goal validation (blank, <=0, impossible & future dates)
│   │   ├── storage.ts                # Versioned LocalStorage read/write with separate keys & corruption recovery
│   │   ├── demoData.ts               # Relative-dated fictional DEMO DATA generator
│   │   ├── calculations.ts           # Rolling 7-day metrics, subject stats, weakest subject, combined filtering
│   │   ├── alerts.ts                 # Dynamic Smart Alerts engine (inactivity dates, weekly pacing, confidence)
│   │   └── insights.ts               # Data-driven Study Insights report generator
│   ├── components/
│   │   ├── Layout.tsx                # Persistent desktop sidebar + compact mobile top/bottom navigation
│   │   ├── AnimatedNumber.tsx        # Reduced-motion-safe tabular numeric counter
│   │   ├── SessionForm.tsx           # Reusable validated form for F1 Create & F3 Edit
│   │   ├── EditSessionModal.tsx      # Prefilled modal for editing existing sessions
│   │   ├── ConfirmDialog.tsx         # Accessible modal confirmation dialog
│   │   ├── SubjectChart.tsx          # Responsive Recharts Bar & Donut subject chart
│   │   └── DailyConsistencyChart.tsx # Responsive Recharts 7-day daily cadence chart
│   └── pages/
│       ├── OverviewPage.tsx          # Main editorial dashboard
│       ├── StudyLogPage.tsx          # Session entry workspace
│       ├── StudyHistoryPage.tsx      # Complete searchable/filterable ledger (table + mobile cards)
│       ├── StudyInsightsPage.tsx     # Research-report analytics & recommendations
│       └── SettingsPage.tsx          # Weekly goal, theme, demo data controls, workspace reset, JSON export
```

---

## 6. Local Setup Instructions

### Prerequisites
- Node.js 20+ and npm

### Install & Run
```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev

# 3. Type-check the codebase
npm run lint

# 4. Build for production
npm run build
```

No environment variables, API keys, database connections, or accounts are required.

---

## 7. How LocalStorage Works

StudySprint stores all data locally in the browser using three separate, schema-versioned LocalStorage keys:

| Key | Purpose |
| :--- | :--- |
| `studysprint:v1:sessions` | Versioned JSON object holding all recorded `StudySession` records (`id`, `date`, `subject`, `minutes`, `confidence`, `createdAt`, `updatedAt`, `isDemo`). |
| `studysprint:v1:goal` | Stored separately to persist the user's positive numeric `weeklyGoalHours` target and timestamp. |
| `studysprint:v1:preferences` | Stored separately to persist UI preferences (`theme`: `light`/`dark`, `chartView`: `bar`/`donut`). |

**Resilience & Privacy**:
- Missing storage on first launch seeds clearly labeled `DEMO DATA` anchored to the user's current local calendar date.
- Corrupted JSON or invalid numeric/date entries are sanitized or safely recovered without crashing or producing `NaN`/`Infinity`.
- All `localStorage` calls are wrapped in `try/catch` blocks so the application continues functioning cleanly even in restricted private/incognito environments.

---

## 8. Testing Instructions

Verify each mandatory requirement manually in both a normal browser window and a private/incognito window:

1. **Add & Validate (F1)**: Open **Study Log**. Attempt to submit with blank minutes, `0` minutes, `-15` minutes, or a future date—confirm clear inline validation errors block submission. Submit a valid entry (including testing `Other` with a custom subject) and confirm the success banner appears and Overview updates immediately.
2. **Persistence & Ordering (F2)**: Open **Study History**. Confirm entries are sorted newest-first with readable dates and durations. Refresh the page and reopen the tab—verify all entries and weekly goal persist.
3. **Edit & Delete (F3)**: Click **Edit** on a session, change its subject, minutes, or confidence, and save—confirm Overview totals, Subject Chart, Weakest Subject, Insights, and Smart Alerts update immediately. Click **Delete**, confirm in the dialog, and verify all metrics recalculate (including deleting the last session of a subject).
4. **Filter & Search (F4)**: In **Study History**, combine Subject filter, Start Date, End Date (confirm both endpoints are included), and Text Search. Verify filtered totals update while the **Overall 7-day dashboard total** remains unchanged. Test a query with no matches to verify the no-results state, then click **Clear Filters**.
5. **Goal & Rolling 7-Day Window (F5)**: Change the weekly goal inline on **Overview** or in **Settings** (test both a goal higher than current hours and a goal lower than current hours to check goal-exceeded state where the bar caps at 100% while displaying the true percentage). Verify that sessions older than 6 days before today are excluded from the 7-day total.
6. **Smart Alerts (F6)**: Confirm the Subject Inactivity alert references an actual subject and last study date (3+ days ago). Log a new session for that subject today and verify its inactivity alert disappears immediately. Verify the Weekly Target alert updates dynamically as hours change.
7. **Responsive Layout**: Resize the viewport to `360px`, `768px`, and `1440px` and confirm zero horizontal overflow, readable Recharts tooltips/axes, and functional mobile navigation.

---

## 9. Tools, Libraries & AI Disclosure

In accordance with IAIB 2026 transparency requirements, the following tools and libraries were used to build this project:

- **AI App Builder / Coding Assistant**: Google AI Studio Build (used for application architecture, TypeScript/React implementation, editorial UI design, and documentation).
- **Core Libraries**:
  - `react` & `react-dom` (UI rendering)
  - `typescript` (static type safety)
  - `vite` & `@vitejs/plugin-react` (build & dev server)
  - `tailwindcss` & `@tailwindcss/vite` (utility-first styling & design tokens)
  - `recharts` (responsive bar, donut, and daily consistency charts)
  - `lucide-react` (accessible interface icons)
- **Fonts**: Google Fonts (`Playfair Display`, `DM Sans`, `IBM Plex Mono`).
- **Runtime APIs**: Standard Web APIs (`localStorage`, `Intl`/`Date`, `Blob` for local JSON export). No external AI or cloud APIs are called at runtime.
