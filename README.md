# CodeAlpha Fitness Tracker App

A React Native, Expo, and TypeScript mobile Fitness Tracker application built with local SQLite persistence (`expo-sqlite`), strict validation, clean repository/service separation, progress analytics, and automated Jest + React Native Testing Library tests.

> **Current Milestone:** **Day 14 — Fitness Progress Analytics & Insights** (built on top of Day 11 foundation, Day 12 workout management, and Day 13 daily activity tracking).

---

## Project Overview

This repository provides an offline-first mobile app for logging workouts and daily activity records, viewing real database-backed summaries, and analyzing fitness progress over time—without fabricated data or unimplemented sensor claims.

### Implemented (Days 11–14)

- **Day 11 — Foundation:** Expo SDK 58 + React Native 0.88 + strict TypeScript architecture, `expo-sqlite` schema/indexes/versioned migrations, `WorkoutRepository`, `DailyActivityRepository`, services, typed errors, reusable UI states, and bottom-tab navigation.
- **Day 12 — Workout Logging & Management:** `DatabaseProvider` synchronization (`workoutsRevision`), `WorkoutsNavigator` native stack (`WorkoutHistory`, `AddWorkout`, `EditWorkout`), reusable `WorkoutForm`/`WorkoutCard`, full CRUD with delete confirmation, and live Dashboard workout summary.
- **Day 13 — Daily Activity Tracking:** Strict activity validation & summary utilities, `DailyActivityForm`/`ActivityCard`, `ActivityNavigator` native stack (`ActivityHistory`, `AddActivity`, `EditActivity`), duplicate-date protection (no silent overwrites), `activitiesRevision` invalidation, and live Dashboard Today's Activity summary.
- **Day 14 — Fitness Progress Analytics & Insights:**
  - **Analytics Domain & Comparison Layer:** Pure calculation functions (`src/utils/analytics.ts`, `src/utils/analyticsRange.ts`) for workout count, duration, recorded workout calories, average duration, workout frequency, daily activity totals, averages over *recorded* days only, most active day, and previous-period comparisons with safe zero-baseline handling.
  - **Supported Date Ranges:** Last 7 days (`7D`), Last 30 days (`30D`), Last 90 days (`90D`), All available records (`All`), and validated Custom range (`YYYY-MM-DD`, end date >= start date).
  - **Accessible Visualizations:** Zero-dependency React Native primitive bar charts (`AnalyticsBarChart`) for Workout Duration by Day, Workout Frequency by Day, Daily Steps Over Time, and Daily Distance Over Time—distinguishing missing/unrecorded days (`null`) from real `0` values, with horizontal scroll on longer ranges and accessible text summaries.
  - **Dedicated `Progress` Tab (`ProgressScreen`):** Period selector, Workout Insights, Daily Activity Insights, Previous Period Comparison, charts, independent source error banners (`Promise.allSettled` via `AnalyticsService`), empty states with direct logging actions, and pull-to-refresh.
  - **Dashboard Progress Overview:** Compact 7-day Progress Overview card on `DashboardScreen` showing live workout count/duration, recorded activity days, average daily steps, and a `View Analytics` link to the `Progress` tab.
  - **Live Synchronization:** `useAnalytics` listens to both `workoutsRevision` and `activitiesRevision`.

---

## Metric Definitions & Data Limitations

- **Workout calories vs. Activity calories:** Displayed **separately** and never summed together to avoid double-counting overlapping measurements.
- **Missing days are not zero:** Unrecorded daily activity days are tracked explicitly (`unrecordedDays` and dashed chart placeholders labeled `"no data recorded"`) and excluded from average denominators.
- **Previous-period comparisons:** Compares the selected period (`7D`, `30D`, `90D`, `Custom`) against the immediately preceding period of equal calendar duration. Percentage change is omitted (`no_previous_baseline`) when the previous value is `0` or absent. Comparisons are omitted for `All records`.
- **Manual entry only:** Automatic step counting, background sensors, Google Fit, Health Connect, and Apple Health are **not** implemented.
- **Zero fabricated data:** Empty states appear whenever no SQLite records exist for a period.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.2`, Expo SDK `58.1.5` |
| Language | TypeScript `~6.0.3` (strict mode) |
| Navigation | React Navigation v7 (`native`, `bottom-tabs`, `native-stack`) |
| Persistence | `expo-sqlite` (`~58.0.20`) |
| Charts | Custom accessible React Native primitive bar charts (no extra native dependency needed) |
| Testing | Jest `~30.5.2`, `jest-expo` `~58.0.18`, `@testing-library/react-native` |
| Linting | ESLint `^9.39.5`, `eslint-config-expo` `~58.0.4` |
| Icons | `@expo/vector-icons` (`Ionicons`) + `expo-font` |

---

## Architecture

```text
App.tsx                         # SafeAreaProvider, ErrorBoundary, DatabaseProvider
src/
  components/                   # ActivityCard, AnalyticsBarChart, ComparisonRow, DailyActivityForm, EmptyState, ErrorBoundary, ErrorState, LoadingState, PeriodSelector, ScreenContainer, WorkoutCard, WorkoutForm
  constants/                    # App config, theme tokens, workout categories
  context/                      # DatabaseContext (workoutsRevision & activitiesRevision)
  database/                     # SQLite init, migrations, schema, workoutRepository, dailyActivityRepository
  hooks/                        # useDatabase, useWorkouts, useDailyActivities, useAnalytics
  models/                       # Validated row-to-domain mappers
  navigation/                   # RootNavigator (Dashboard, Workouts, Activity, Progress), WorkoutsNavigator, ActivityNavigator
  screens/                      # DashboardScreen, Workouts/Add/Edit screens, Activity/Add/Edit screens, ProgressScreen
  services/                     # databaseService, WorkoutService, DailyActivityService, AnalyticsService
  tests/                        # Jest unit, service, and RNTL screen tests
  types/                        # workout, activity, database, analytics interfaces
  utils/                        # date, errors, id, validation, workoutForm, workoutSummary, activityForm, activitySummary, analytics, analyticsRange
```

---

## Database Schema (v1)

SQLite PRAGMAs applied on open: `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;`.
- `schema_migrations` (`version`, `name`, `applied_at`)
- `workouts` (`id`, `name`, `category`, `duration_minutes`, `calories_burned`, `workout_date`, `notes`, `created_at`)
- `daily_activities` (`id`, `activity_date UNIQUE`, `steps`, `distance_km`, `calories_burned`, `active_minutes`)

---

## Installation & Development Commands

```bash
npm install
npm start                                                # Start Expo dev server
npm run android                                          # Open on Android emulator/device
npm run ios                                              # Open on iOS simulator/device (macOS)
npm run web                                              # Open in web browser
npm test -- --runInBand                                  # Run Jest unit & screen tests
npm run typecheck                                        # Run TypeScript check (tsc --noEmit)
npm run lint                                             # Run ESLint across the repository
npx --yes expo-doctor                                    # Validate Expo dependency compatibility
npm run export:android -- --output-dir .expo-export-check # Validate Android Hermes bundle export
```

---

## Testing & Android Verification Status

- Automated unit, service, and React Native Testing Library tests run against a deterministic in-memory `SqlDatabaseClient` double (`src/tests/helpers/mockDatabase.ts`).
- **Physical Android Verification:** Native `expo-sqlite` persistence and chart rendering on a physical Android device or emulator have **not** yet been verified from this environment. Mocked tests and Hermes bundle export validate logic and bundling only.
