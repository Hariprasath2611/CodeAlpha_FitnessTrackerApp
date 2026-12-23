export const SCHEMA_TABLES = {
  migrations: 'schema_migrations',
  workouts: 'workouts',
  dailyActivities: 'daily_activities',
} as const;

export const CREATE_SCHEMA_MIGRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${SCHEMA_TABLES.migrations} (
  version INTEGER PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);
`.trim();

export const CREATE_WORKOUTS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${SCHEMA_TABLES.workouts} (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) > 0),
  category TEXT NOT NULL CHECK(category IN ('cardio', 'strength', 'flexibility', 'sports', 'hiit', 'walking', 'cycling', 'other')),
  duration_minutes REAL NOT NULL CHECK(duration_minutes > 0),
  calories_burned REAL NOT NULL CHECK(calories_burned >= 0),
  workout_date TEXT NOT NULL CHECK(length(workout_date) = 10),
  notes TEXT,
  created_at TEXT NOT NULL
);
`.trim();

export const CREATE_WORKOUTS_INDEXES_SQL = `
CREATE INDEX IF NOT EXISTS idx_workouts_workout_date
  ON ${SCHEMA_TABLES.workouts}(workout_date DESC);

CREATE INDEX IF NOT EXISTS idx_workouts_category
  ON ${SCHEMA_TABLES.workouts}(category);

CREATE INDEX IF NOT EXISTS idx_workouts_date_created
  ON ${SCHEMA_TABLES.workouts}(workout_date DESC, created_at DESC);
`.trim();

export const CREATE_DAILY_ACTIVITIES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${SCHEMA_TABLES.dailyActivities} (
  id TEXT PRIMARY KEY NOT NULL,
  activity_date TEXT NOT NULL UNIQUE CHECK(length(activity_date) = 10),
  steps INTEGER NOT NULL CHECK(steps >= 0),
  distance_km REAL NOT NULL CHECK(distance_km >= 0),
  calories_burned REAL NOT NULL CHECK(calories_burned >= 0),
  active_minutes INTEGER NOT NULL CHECK(active_minutes >= 0)
);
`.trim();

export const CREATE_DAILY_ACTIVITIES_INDEXES_SQL = `
CREATE INDEX IF NOT EXISTS idx_daily_activities_date
  ON ${SCHEMA_TABLES.dailyActivities}(activity_date DESC);
`.trim();
