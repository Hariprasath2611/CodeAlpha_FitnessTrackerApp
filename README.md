# CodeAlpha Fitness Tracker App

A React Native, Expo, and TypeScript mobile Fitness Tracker application built with local SQLite persistence (`expo-sqlite`), strict validation, clean repository/service separation, and automated Jest + React Native Testing Library tests.

> **Current Milestone:** **Day 12 — Workout Logging & Management Module** (built on top of the Day 11 foundation).

---

## Project Overview

This repository provides an offline-first mobile app for logging, browsing, editing, and deleting workouts backed directly by local SQLite storage, alongside real database-backed summary metrics on the Dashboard.

### Implemented (Day 11 + Day 12)

#### Day 11 — Foundation
- Expo SDK 58 + React Native 0.88 + TypeScript (strict mode) initialization.
- Modular `src/` architecture separating constants, types, models, database, repositories, services, context, hooks, navigation, screens, components, utilities, and tests.
- Local SQLite database infrastructure (`expo-sqlite`) with `schema_migrations`, `workouts`, and `daily_activities` tables, `CHECK`/`UNIQUE` constraints, indexes, and transaction-safe versioned migrations.
- Typed `WorkoutRepository`, `DailyActivityRepository`, `WorkoutService`, `DailyActivityService`, and singleton `databaseService`.
- Strict input validation, calendar date validation, runtime row-to-model mapping, and typed errors (`ValidationError`, `DatabaseError`, `NotFoundError`).
- Bottom-tab navigation shell (`Overview`, `Workouts`, `Activity`) with `ErrorBoundary`, `LoadingState`, `EmptyState`, `ErrorState`, and `ScreenContainer`.

#### Day 12 — Workout Logging & Management
- **Shared Database Context & Synchronization:** `DatabaseProvider` (`src/context/DatabaseContext.tsx`) exposes the initialized `FitnessDatabaseContext` plus workout revision invalidation so Dashboard and Workout History stay synchronized after creates, edits, and deletes.
- **Workout Navigation Stack:** Nested `@react-navigation/native-stack` inside the `Workouts` tab (`WorkoutHistory`, `AddWorkout`, `EditWorkout`).
- **Reusable Components:**
  - `WorkoutForm` — keyboard-friendly form with workout name, category chip selector (`WORKOUT_CATEGORIES`), duration (min), calories (kcal), date (`YYYY-MM-DD`), optional notes, field-level error feedback, loading spinner, Save/Cancel controls, and double-submit protection.
  - `WorkoutCard` — displays workout name, category badge, duration, calories burned, workout date, and optional notes preview.
- **Screens:**
  - `WorkoutsScreen` (`WorkoutHistory`) — chronological `FlatList` backed by `WorkoutService.listWorkouts()`, pull-to-refresh, Loading/Empty/Error+Retry states, Add Workout button, and tap-to-edit navigation.
  - `AddWorkoutScreen` — creates workouts via `WorkoutService.createWorkout()` with form validation aligned to repository rules.
  - `EditWorkoutScreen` — fetches workout by ID via `WorkoutService.getWorkoutById()`, handles missing records, updates via `WorkoutService.updateWorkout()`, and deletes via `Alert.alert` confirmation + `WorkoutService.deleteWorkout()`.
  - `DashboardScreen` — displays only real persisted workout metrics (total workouts, total time, total calories burned, and latest workout) with zero fabricated data.

### Planned (Upcoming Milestones)
- Manual daily activity entry, editing, and date-range history UI.
- Progress charts and weekly/monthly aggregations derived from real saved records.
- Optional device health/pedometer integration (only when real native APIs and permissions are properly configured and tested on physical hardware).
- Physical Android device verification of native `expo-sqlite` persistence.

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
  components/                   # EmptyState, ErrorBoundary, ErrorState, LoadingState, ScreenContainer, WorkoutCard, WorkoutForm
  constants/                    # App config, theme tokens, workout categories
  context/                      # DatabaseContext & revision invalidation
  database/
    database.ts                 # Database connection, PRAGMAs, transaction helper
    migrations.ts               # Versioned migration runner & schema history
    schema.ts                   # SQLite table DDL and index definitions
    repositories/
      workoutRepository.ts      # Parameterized CRUD & filtered queries for workouts
      dailyActivityRepository.ts# Parameterized CRUD, date-range queries, upsert for daily activity
  hooks/                        # useDatabase, useWorkouts
  models/                       # Validated row-to-domain model mappers (no unsafe casts)
  navigation/                   # RootNavigator (tabs) & WorkoutsNavigator (native stack)
  screens/                      # DashboardScreen, WorkoutsScreen, AddWorkoutScreen, EditWorkoutScreen, ActivityScreen
  services/                     # databaseService singleton, WorkoutService, DailyActivityService
  tests/                        # Jest unit, service-flow, and RNTL screen tests
  types/                        # Domain, row, query, and database interfaces
  utils/                        # date, errors, id, validation, workoutForm, workoutSummary
```

---

## Validation Behavior

Form validation (`src/utils/workoutForm.ts`) parses user input and delegates directly to `validateCreateWorkoutInput` (`src/utils/validation.ts`) so UI validation and repository validation share a single source of truth:
- **Name:** Required, trimmed, max 120 characters.
- **Category:** Must be a supported `WorkoutCategory`.
- **Duration (minutes):** Required, finite number `> 0`.
- **Calories burned:** Required, finite number `>= 0`.
- **Workout date:** Required real calendar date in `YYYY-MM-DD` format.
- **Notes:** Optional, trimmed (empty strings normalized to `null`), max 1000 characters.

No SQL exists inside UI components; all reads and writes flow through `WorkoutService` → `WorkoutRepository` using parameterized queries.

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
npm start              # Start Expo dev server
npm run android        # Open on Android emulator/device
npm run ios            # Open on iOS simulator/device (macOS)
npm run web            # Open in web browser
npm test               # Run Jest unit & screen tests
npm run typecheck      # Run TypeScript check (tsc --noEmit)
npm run lint           # Run ESLint across the repository
npm run export:android # Validate Android Hermes bundle export
npx expo-doctor        # Validate Expo dependency compatibility
```

---

## Testing & Android Verification Status

- Automated unit, service-flow, and React Native Testing Library screen tests run against a deterministic in-memory `SqlDatabaseClient` double (`src/tests/helpers/mockDatabase.ts`).
- **Physical Android Verification:** Native `expo-sqlite` persistence on a physical Android device or emulator has **not** yet been verified from this workstation environment. Mocked tests and JS bundle export validate logic and bundling only—on-device create/edit/delete/force-close/reopen verification remains pending via Expo Go (or a development build if needed for the SDK version).
- No device step-count sensors or fabricated workout/activity records are used in Day 12.
