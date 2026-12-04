-- Visely app (iPhone/Android): health data from Apple Health and Health Connect.
-- The native app reads steps, sleep, resting heart rate, HRV, calories, workouts
-- and weight on the phone and saves them with these new source labels.
-- Run once in the Supabase SQL Editor. Safe to run twice.

alter table public.daily_health drop constraint if exists daily_health_source_check;
alter table public.daily_health add constraint daily_health_source_check
  check (source in ('manual', 'garmin', 'claude', 'apple_health', 'health_connect'));

alter table public.cardio_sessions drop constraint if exists cardio_sessions_source_check;
alter table public.cardio_sessions add constraint cardio_sessions_source_check
  check (source in ('manual', 'garmin', 'strava', 'claude', 'apple_health', 'health_connect'));
