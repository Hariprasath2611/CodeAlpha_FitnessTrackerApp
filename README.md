# CodeAlpha Fitness Tracker App

An offline-first React Native, Expo, and TypeScript mobile Fitness Tracker application built with local SQLite persistence (`expo-sqlite`), strict validation, repository/service separation, fitness progress analytics, configurable goals, settings, and automated Jest + React Native Testing Library tests.

> **Project Status:** **Complete (Days 11–15)** — all planned software modules implemented, tested, linted, typechecked, exported for Android, and pushed cleanly to `origin/main`. Native physical-device QA remains pending until run on an Android device or emulator.

---

## Complete Feature List

- **Local SQLite Persistence (Schema v2):**
  - `schema_migrations`, `workouts`, `daily_activities`, and `fitness_goals` tables.
  - Transaction-safe, idempotent versioned migrations (v1 → v2 preserves all existing workouts and activity records).
  - Parameterized SQL exclusively inside repository classes; zero SQL inside UI components.
- **Workout Logging & Management:**
  - Create, browse chronologically, edit, and delete workouts (with confirmation dialog).
  - Name, category (`cardio`, `strength`, `flexibility`, `sports`, `hiit`, `walking`, `cycling`, `other`), duration (min), calories burned (kcal), date (`YYYY-MM-DD`), optional notes.
  - Strict validation, loading/empty/error+retry states, pull-to-refresh, and double-submit protection.
- **Daily Activity Tracking:**
  - Manual daily logging, editing, and deletion (with confirmation dialog) for `activityDate`, `steps`, `distanceKm`, `caloriesBurned`, and `activeMinutes`.
  - Unique date enforcement with clear duplicate-date error handling (never silently overwrites data).
  - Today's Activity summary card plus chronological `FlatList` history.
- **Fitness Progress Analytics & Insights (`Progress` tab):**
  - Preset date ranges (`7D`, `30D`, `90D`, `All`) plus validated `Custom` date range.
  - Workout Insights, Daily Activity Insights (missing days excluded from averages), and Previous Period Comparisons (safe zero-baseline handling).
  - Separate display of workout calories and daily activity calories to avoid double-counting.
  - Four accessible React Native primitive bar charts (Workout Duration, Workout Frequency, Daily Steps, Daily Distance) distinguishing real `0` values from unrecorded `null` days.
- **Configurable Fitness Goals:**
  - Daily step goal, daily active-minutes goal, and weekly workout-count goal stored in SQLite (`fitness_goals`).
  - Sensible editable defaults (8,000 steps/day, 30 min/day, 4 workouts/week) with strict positive-integer & range validation.
  - Progress bars showing target, actual, remaining/exceeded values, percentage completed, and honest `no_data` state when today's activity is missing.
- **Live Dashboard:**
  - Overall workout summary & latest workout card.
  - Today's Activity summary.
  - Compact 7-day Progress Overview.
  - Live Fitness Goals progress bars.
  - Automatic synchronization across all screens via `DatabaseProvider` (`workoutsRevision`, `activitiesRevision`, `goalsRevision`).
- **Settings (`Settings` tab):**
  - App name, version (`APP_CONFIG`), and schema version.
  - Working navigation to Manage Fitness Goals.
  - Data & Privacy details (local SQLite only, no account/cloud sync/tracking).
  - Manual data-entry limitations and About section.

---

## Local Storage & Known Limitations

- **Local-only storage:** All workouts, daily activities, and fitness goals live exclusively on-device in SQLite (`fitness_tracker.db`, `PRAGMA foreign_keys = ON;`, `PRAGMA journal_mode = WAL;`).
- **No cloud sync or authentication:** No backend, user accounts, or third-party analytics exist in this version.
- **Manual data entry only:** Automatic step counting, background sensors, Google Fit, Health Connect, and Apple Health are **not** implemented.
- **No fabricated metrics:** Empty states appear honestly whenever no records exist.
- **Separate calorie metrics:** Workout calories and daily activity calories are never summed together.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.2`, Expo SDK `58.1.5` |
| Language | TypeScript `~6.0.3` (strict mode) |
| Navigation | React Navigation v7 (`native`, `bottom-tabs`, `native-stack`) |
| Persistence | `expo-sqlite` (`~58.0.20`) |
| Charts & Progress | Custom accessible React Native primitive visualizations |
| Testing | Jest `~30.5.2`, `jest-expo` `~58.0.18`, `@testing-library/react-native` `^14.1.1` |
| Linting | ESLint `^9.39.5`, `eslint-config-expo` `~58.0.4` |
| Icons | `@expo/vector-icons` (`Ionicons`) + `expo-font` |

---

## Architecture

```text
App.tsx                         # SafeAreaProvider, ErrorBoundary, DatabaseProvider
src/
  components/                   # ActivityCard, AnalyticsBarChart, ComparisonRow, DailyActivityForm, EmptyState, ErrorBoundary, ErrorState, GoalCard, GoalForm, GoalProgressBar, LoadingState, PeriodSelector, ScreenContainer, WorkoutCard, WorkoutForm
  constants/                    # app, goals, theme, workouts
  context/                      # DatabaseContext (workoutsRevision, activitiesRevision, goalsRevision)
  database/
    database.ts                 # Connection, PRAGMAs, transaction helper
    migrations.ts               # v1 initial schema & v2 fitness_goals migration (APP_MIGRATIONS)
    schema.ts                   # SQLite table DDL and index definitions
    repositories/               # workoutRepository, dailyActivityRepository, goalRepository
  hooks/                        # useDatabase, useWorkouts, useDailyActivities, useAnalytics, useGoals
  models/                       # Validated row-to-domain mappers
  navigation/                   # RootNavigator (5 tabs), WorkoutsNavigator, ActivityNavigator, SettingsNavigator
  screens/                      # Dashboard, Workouts/Add/Edit, Activity/Add/Edit, Progress, Goals, Settings
  services/                     # databaseService, WorkoutService, DailyActivityService, AnalyticsService, GoalService
  tests/                        # Jest unit, persistence/migration, service, and RNTL screen tests
  types/                        # workout, activity, database, analytics, goals interfaces
  utils/                        # date, errors, id, validation, workoutForm/Summary, activityForm/Summary, analytics/Range, goalValidation/Progress
```

---

## Setup & Development Commands

```bash
npm install
npm start                                                # Start Expo dev server
npm run android                                          # Open on Android emulator/device
npm run ios                                              # Open on iOS simulator/device (macOS)
npm run web                                              # Open in web browser
npm test -- --runInBand                                  # Run all Jest unit & screen tests
npm run typecheck                                        # Run TypeScript check (tsc --noEmit)
npm run lint                                             # Run ESLint across the repository
npx --yes expo-doctor                                    # Validate Expo dependency compatibility
npm run export:android -- --output-dir .expo-export-check # Validate Android Hermes bundle export
```

## Android Build Instructions

- **Quick JS Bundle Verification:** `npm run export:android -- --output-dir .expo-export-check`
- **Local Development / Release Build:** `npx expo run:android` (requires local Android Studio / SDK)
- **Cloud Build with EAS:** `npx eas-cli@latest build --platform android --profile development` (or `--profile production`)

---

## Testing & Physical Android QA Status

- Automated unit, migration/persistence, service, and React Native Testing Library tests execute against a deterministic in-memory `SqlDatabaseClient` double (`src/tests/helpers/mockDatabase.ts`).
- **Physical Android Verification:** Native `expo-sqlite` persistence, app restart survival, smaller-screen scrolling, and keyboard behavior on a physical Android device or emulator have **not** yet been verified from this environment.
