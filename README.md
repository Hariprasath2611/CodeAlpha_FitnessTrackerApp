# CodeAlpha Fitness Tracker App

A React Native, Expo, and TypeScript mobile Fitness Tracker application built with local SQLite persistence (`expo-sqlite`), strict validation, clean repository/service separation, and automated Jest tests.

> **Current Milestone:** **Day 11 — Project Foundation** (architecture, database schema, migration engine, typed repositories/services, navigation shell, reusable UI states, and unit tests).

---

## Project Overview

This repository establishes a maintainable, offline-first foundation for tracking workouts and daily physical activity on mobile devices without premature feature bloat or fabricated sensor data.

### Implemented (Day 11)

- Expo SDK 58 + React Native 0.88 + TypeScript (strict mode) initialization.
- Modular `src/` architecture separating constants, types, models, database, repositories, services, hooks, navigation, screens, components, utilities, and tests.
- Local SQLite database infrastructure (`expo-sqlite`) with:
  - `schema_migrations`, `workouts`, and `daily_activities` tables
  - Primary keys, `CHECK` constraints, `UNIQUE` date constraint, and query indexes
  - Sequential, transaction-safe versioned migration engine
  - Typed `SqlDatabaseClient` adapter enabling deterministic unit testing without unsafe casts
- Typed `WorkoutRepository` and `DailyActivityRepository` with parameterized SQL CRUD operations, date and date-range queries, and daily activity upsert by date.
- Application-level `WorkoutService`, `DailyActivityService`, singleton `databaseService`, and `useDatabase` initialization hook.
- Strict input validation, calendar date validation, runtime SQLite row-to-model mapping, and typed error classes (`ValidationError`, `DatabaseError`, `NotFoundError`).
- Bottom-tab navigation shell (`Overview`, `Workouts`, `Activity`) with `ErrorBoundary`, `LoadingState`, `EmptyState`, `ErrorState`, and `ScreenContainer`.
- ESLint (`eslint-config-expo` flat config), Jest (`jest-expo`), TypeScript strict checking, and Android bundle export scripts.
- Automated unit tests covering database initialization, migrations, rollback behavior, repository CRUD, validation, corrupted row detection, and error handling.

### Planned (Upcoming Milestones)

- Interactive workout creation, editing, deletion, search, and category filtering UI.
- Manual daily activity entry and editing UI.
- Dashboard summaries, weekly/monthly aggregations, and progress charts derived from real saved records.
- Optional device health/pedometer integration (only when real native sensor APIs and permissions are properly configured and tested on physical hardware).
- End-to-end verification on a physical Android device or emulator.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.2`, Expo SDK `58.1.5` |
| Language | TypeScript `~6.0.3` (strict mode) |
| Navigation | React Navigation v7 (`@react-navigation/native`, `@react-navigation/bottom-tabs`) |
| Persistence | `expo-sqlite` (`~58.0.20`) |
| Testing | Jest `~30.5.2`, `jest-expo` `~58.0.18` |
| Linting | ESLint `^9.39.5`, `eslint-config-expo` `~58.0.4` |
| Icons | `@expo/vector-icons` (`Ionicons`) |

---

## Architecture

```text
App.tsx                         # Entry point (SafeAreaProvider, ErrorBoundary, DB bootstrap)
src/
  components/                   # Reusable UI states (Loading, Empty, Error, ErrorBoundary, ScreenContainer)
  constants/                    # App config, design tokens, workout categories
  database/
    database.ts                 # Database connection, PRAGMAs, transaction helper
    migrations.ts               # Versioned migration runner & schema history
    schema.ts                   # SQLite table DDL and index definitions
    repositories/
      workoutRepository.ts      # Parameterized CRUD & filtered queries for workouts
      dailyActivityRepository.ts# Parameterized CRUD, date-range queries, upsert for daily activity
  hooks/                        # useDatabase bootstrap/retry hook
  models/                       # Validated row-to-domain model mappers (no unsafe casts)
  navigation/                   # RootNavigator bottom-tab shell & route param types
  screens/                      # Foundation screens (Dashboard, Workouts, Activity)
  services/                     # Database context singleton, WorkoutService, DailyActivityService
  tests/                        # Jest unit tests & in-memory SqlDatabaseClient double
  types/                        # Domain, row, query, and database interfaces
  utils/                        # Date helpers, ID generator, typed errors, input validators
```

---

## Database Schema (v1)

SQLite PRAGMAs applied on initialization:
- `PRAGMA foreign_keys = ON;`
- `PRAGMA journal_mode = WAL;`

### `schema_migrations`

| Column | Type | Constraints |
| --- | --- | --- |
| `version` | `INTEGER` | `PRIMARY KEY NOT NULL` |
| `name` | `TEXT` | `NOT NULL` |
| `applied_at` | `TEXT` | `NOT NULL` |

### `workouts`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `name` | `TEXT` | `NOT NULL CHECK(length(trim(name)) > 0)` |
| `category` | `TEXT` | `NOT NULL CHECK(category IN (...))` |
| `duration_minutes` | `REAL` | `NOT NULL CHECK(duration_minutes > 0)` |
| `calories_burned` | `REAL` | `NOT NULL CHECK(calories_burned >= 0)` |
| `workout_date` | `TEXT` | `NOT NULL CHECK(length(workout_date) = 10)` |
| `notes` | `TEXT` | Nullable |
| `created_at` | `TEXT` | `NOT NULL` |

Indexes:
- `idx_workouts_workout_date` on `workouts(workout_date DESC)`
- `idx_workouts_category` on `workouts(category)`
- `idx_workouts_date_created` on `workouts(workout_date DESC, created_at DESC)`

### `daily_activities`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` |
| `activity_date` | `TEXT` | `NOT NULL UNIQUE CHECK(length(activity_date) = 10)` |
| `steps` | `INTEGER` | `NOT NULL CHECK(steps >= 0)` |
| `distance_km` | `REAL` | `NOT NULL CHECK(distance_km >= 0)` |
| `calories_burned` | `REAL` | `NOT NULL CHECK(calories_burned >= 0)` |
| `active_minutes` | `INTEGER` | `NOT NULL CHECK(active_minutes >= 0)` |

Indexes:
- `idx_daily_activities_date` on `daily_activities(activity_date DESC)`

---

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd CodeAlpha_FitnessTrackerApp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

---

## Development Commands

```bash
npm start              # Start Expo dev server
npm run android        # Open on Android emulator/device
npm run ios            # Open on iOS simulator/device (macOS)
npm run web            # Open in web browser
npm test               # Run Jest unit tests
npm run typecheck      # Run TypeScript compiler check (tsc --noEmit)
npm run lint           # Run ESLint across the repository
npm run export:android # Validate Android JS bundle export
npx expo-doctor        # Validate Expo dependency compatibility
```

---

## Testing Notes

Automated unit tests execute against a deterministic in-memory `SqlDatabaseClient` double in `src/tests/helpers/mockDatabase.ts`. They verify validation rules, migration ordering/rollback, transaction error handling, parameterized SQL generation, repository CRUD, and row-mapping safety.

> **Important:** Mocked unit tests do **not** replace native SQLite execution on a physical Android/iOS device. Physical device testing of `expo-sqlite` persistence, app restarts, and navigation remains pending until a device/emulator build is run.

No step-count sensors or fabricated activity values are integrated in Day 11.
