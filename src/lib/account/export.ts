/**
 * Which tables belong to a user's data export, and which columns are left out
 * because they are secrets (access token hashes, encrypted Garmin tokens, push keys).
 * Every table here references auth.users with "on delete cascade", so deleting the
 * auth user removes all of it; photos in storage are removed separately.
 */
export const EXPORT_TABLES: { table: string; owner: "id" | "user_id"; columns?: string }[] = [
  { table: "profiles", owner: "id" },
  { table: "billing", owner: "user_id", columns: "comp, trial_ends_at, status, plan, current_period_end, cancel_at_period_end, updated_at" },
  { table: "nutrition_goals", owner: "user_id" },
  { table: "foods", owner: "user_id" },
  { table: "diary_entries", owner: "user_id" },
  { table: "meal_templates", owner: "user_id" },
  { table: "recipes", owner: "user_id" },
  { table: "recipe_ingredients", owner: "user_id" },
  { table: "water_logs", owner: "user_id" },
  { table: "weight_entries", owner: "user_id" },
  { table: "body_measurements", owner: "user_id" },
  { table: "planned_sessions", owner: "user_id" },
  { table: "progress_photos", owner: "user_id" },
  { table: "exercises", owner: "user_id" },
  { table: "workout_plans", owner: "user_id" },
  { table: "plan_exercises", owner: "user_id" },
  { table: "workouts", owner: "user_id" },
  { table: "workout_sets", owner: "user_id" },
  { table: "workout_exercise_notes", owner: "user_id" },
  { table: "cardio_sessions", owner: "user_id" },
  { table: "cardio_templates", owner: "user_id" },
  { table: "daily_health", owner: "user_id" },
  { table: "skin_logs", owner: "user_id" },
  { table: "medications", owner: "user_id" },
  { table: "medication_logs", owner: "user_id" },
  { table: "routine_runs", owner: "user_id" },
  { table: "day_notes", owner: "user_id" },
  { table: "ai_usage", owner: "user_id" },
  { table: "feedback", owner: "user_id" },
  { table: "api_tokens", owner: "user_id", columns: "id, name, token_prefix, can_write, created_at, last_used_at, revoked_at" },
  { table: "garmin_connections", owner: "user_id", columns: "display_name, time_zone, status, last_sync_at, created_at, updated_at" },
  { table: "strava_connections", owner: "user_id", columns: "athlete_name, status, created_at, updated_at" },
  { table: "push_subscriptions", owner: "user_id", columns: "id, created_at" },
];

export const PHOTO_BUCKET = "progress-photos";

/** File name for the download, e.g. visely-export-2026-11-30.json */
export function exportFileName(date: string) {
  return `visely-export-${date}.json`;
}
