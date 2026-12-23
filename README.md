# CodeAlpha Fitness Tracker App

A React Native, Expo, and TypeScript mobile Fitness Tracker application built with local SQLite persistence (`expo-sqlite`), strict validation, clean repository/service separation, and automated Jest + React Native Testing Library tests.

> **Current Milestone:** **Day 13 — Daily Activity Tracking Module** (built on top of Day 11 foundation and Day 12 workout logging/management).

---

## Project Overview

This repository provides an offline-first mobile app for logging, browsing, editing, and deleting workouts and daily activity records backed directly by local SQLite storage, with live database-backed summaries on the Dashboard.

### Implemented (Days 11–13)

#### Day 11 — Foundation
- Expo SDK 58 + React Native 0.88 + TypeScript (strict mode) initialization.
- Modular `src/` architecture separating constants, types, models, database, repositories, services, context, hooks, navigation, screens, components, utilities, and tests.
- Local SQLite database infrastructure (`expo-sqlite`) with `schema_migrations`, `workouts`, and `daily_activities` tables, `CHECK`/`UNIQUE` constraints, indexes, and transaction-safe versioned migrations.
- Typed `WorkoutRepository`, `DailyActivityRepository`, `WorkoutService`, `DailyActivityService`, and singleton `databaseService`.
- Strict input validation, calendar date validation, runtime row-to-model mapping, and typed errors (`ValidationError`, `DatabaseError`, `NotFoundError`).
- Bottom-tab navigation shell (`Overview`, `Workouts`, `Activity`) with `ErrorBoundary`, `LoadingState`, `EmptyState`, `ErrorState`, and `ScreenContainer`.

#### Day 12 — Workout Logging & Management
- `DatabaseProvider` (`src/context/DatabaseContext.tsx`) with `workoutsRevision` invalidation.
- Nested `@react-navigation/native-stack` inside the `Workouts` tab (`WorkoutHistory`, `AddWorkout`, `EditWorkout`).
- Reusable `WorkoutForm` and `WorkoutCard` components.
- Full create, history (`FlatList`), edit, delete (with confirmation), and real Dashboard workout summary integration.

#### Day 13 — Daily Activity Tracking
- **Activity Data Fields:** `activityDate` (`YYYY-MM-DD`, unique per day), `steps` (non-negative integer), `distanceKm` (non-negative finite number), `caloriesBurned` (non-negative finite number), `activeMinutes` (non-negative integer).
- **Validation & Summary Utilities:** `src/utils/activityForm.ts` (strict integer/decimal parsing rejecting `NaN`, `Infinity`, malformed strings, negative numbers, and invalid calendar dates, delegating final checks to `validateCreateDailyActivityInput`) and `src/utils/activitySummary.ts` (date lookup, totals, and display formatters).
- **Reusable Components:** `DailyActivityForm` (keyboard-friendly numeric inputs, field-level errors, Save/Cancel, loading state, double-submit guard, service error banner) and `ActivityCard` (date, optional `Today` badge, steps, distance, calories, active minutes).
- **Activity Navigation Stack:** Nested `@react-navigation/native-stack` (`ActivityNavigator`) inside the `Activity` tab (`ActivityHistory`, `AddActivity`, `EditActivity`).
- **Screens:**
  - `ActivityScreen` — Today's activity summary card (or genuine empty state when no record exists for today) + chronological `FlatList` history (newest first), pull-to-refresh, Loading/Empty/Error+Retry states, Add Activity button, and tap-to-edit.
  - `AddActivityScreen` — creates records via `DailyActivityService.createActivity()`; rejects duplicate dates with a clear error message instead of silently overwriting existing data.
  - `EditActivityScreen` — fetches record by ID, handles missing records, updates via `DailyActivityService.updateActivity()`, handles duplicate-date edit conflicts, and deletes with `Alert.alert` confirmation (preserving data on cancel).
- **Synchronization & Dashboard Integration:** Extended `DatabaseProvider` with `activitiesRevision` / `notifyActivitiesChanged` (preserving `workoutsRevision`). Added a compact Today's Activity section on `DashboardScreen` with persisted steps, distance, calories burned, active minutes (or genuine empty state), and navigation to the Activity tab.

### Current Limitations & Planned Features
- **Manual entry only:** Automatic step counting, background sensors, Google Fit, Health Connect, and Apple Health are **not** implemented.
- **No fabricated metrics:** Empty states appear whenever no database record exists.
- Progress charts and weekly/monthly trend visualizations are planned for future milestones.
- Physical Android verification of native `expo-sqlite` persistence remains pending.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.2`, Expo SDK `58.1.5` |
| Language | TypeScript `~6.0.3` (strict mode) |
| Navigation | React Navigation v7 (`native`, `bottom-tabs`, `native-stack`) |
| Persistence | `expo-sqlite` (`~58.0.20`) |
| Testing | Jest `~30.5.2`, `jest-expo` `~58.0.18`, `@testing-library/react-native` |
| Linting | ESLint `^9.39.5`, `eslint-config-expo` `~58.0.4` |
| Icons | `@expo/vector-icons` (`Ionicons`) + `expo-font` |

---

## Architecture

```text
App.tsx                         # Entry point (SafeAreaProvider, ErrorBoundary, DatabaseProvider)
src/
  components/                   # ActivityCard, DailyActivityForm, EmptyState, ErrorBoundary, ErrorState, LoadingState, ScreenContainer, WorkoutCard, WorkoutForm
  constants/                    # App config, theme tokens, workout categories
  context/                      # DatabaseContext (workoutsRevision & activitiesRevision)
  database/
    database.ts                 # Database connection, PRAGMAs, transaction helper
    migrations.ts               # Versioned migration runner & schema history
    schema.ts                   # SQLite table DDL and index definitions
    repositories/
      workoutRepository.ts      # Parameterized CRUD & filtered queries for workouts
      dailyActivityRepository.ts# Parameterized CRUD, date-range queries, unique date handling
  hooks/                        # useDatabase, useWorkouts, useDailyActivities
  models/                       # Validated row-to-domain model mappers (no unsafe casts)
  navigation/                   # RootNavigator (tabs), WorkoutsNavigator & ActivityNavigator (native stacks)
  screens/                      # DashboardScreen, Workouts/Add/Edit screens, Activity/Add/Edit screens
  services/                     # databaseService singleton, WorkoutService, DailyActivityService
  tests/                        # Jest unit, service-flow, and RNTL screen tests
  types/                        # Domain, row, query, and database interfaces
  utils/                        # date, errors, id, validation, workoutForm, workoutSummary, activityForm, activitySummary
```

---

## Daily Activity Validation Rules

Form validation (`src/utils/activityForm.ts`) strictly parses user input before delegating to `validateCreateDailyActivityInput` (`src/utils/validation.ts`):
- **Activity date:** Required real calendar date in `YYYY-MM-DD` format (unique across `daily_activities`).
- **Steps:** Required whole integer `>= 0` (rejects decimals, negatives, `NaN`, `Infinity`, malformed text).
- **Distance (km):** Required finite decimal `>= 0`.
- **Calories burned (kcal):** Required finite decimal `>= 0`.
- **Active minutes:** Required whole integer `>= 0`.

No SQL exists inside UI components; all reads and writes flow through `DailyActivityService` → `DailyActivityRepository` using parameterized queries.

---

## Database Schema (v1)

SQLite PRAGMAs applied on initialization:
- `PRAGMA foreign_keys = ON;`
- `PRAGMA journal_mode = WAL;`

Tables:
- `schema_migrations` (`version`, `name`, `applied_at`)
- `workouts` (`id`, `name`, `category`, `duration_minutes`, `calories_burned`, `workout_date`, `notes`, `created_at`) with indexes on `workout_date DESC`, `category`, and `(workout_date DESC, created_at DESC)`.
- `daily_activities` (`id`, `activity_date UNIQUE`, `steps`, `distance_km`, `calories_burned`, `active_minutes`) with index on `activity_date DESC`.

---

## Installation & Development Commands

```bash
npm install
npm start                                           # Start Expo dev server
npm run android                                     # Open on Android emulator/device
npm run ios                                         # Open on iOS simulator/device (macOS)
npm run web                                         # Open in web browser
npm test -- --runInBand                             # Run Jest unit & screen tests
npm run typecheck                                   # Run TypeScript check (tsc --noEmit)
npm run lint                                        # Run ESLint across the repository
npx --yes expo-doctor                               # Validate Expo dependency compatibility
npm run export:android -- --output-dir .expo-export-check # Validate Android Hermes bundle export
```

---

## Testing & Android Verification Status

- Automated unit, service-flow, and React Native Testing Library screen tests run against a deterministic in-memory `SqlDatabaseClient` double (`src/tests/helpers/mockDatabase.ts`).
- **Physical Android Verification:** Native `expo-sqlite` persistence on a physical Android device or emulator has **not** yet been verified from this environment. Mocked tests and JS bundle export validate logic and bundling only—on-device create/edit/delete/force-close/reopen verification remains pending.
