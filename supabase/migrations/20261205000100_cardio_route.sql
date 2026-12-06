-- Route and headline values for cardio sessions (from the Garmin sync).
-- route_polyline: GPS track as an encoded polyline; '' = checked, no route (indoor).
-- Run once in the Supabase SQL Editor. Safe to run twice.

alter table public.cardio_sessions
  add column if not exists route_polyline text check (char_length(route_polyline) <= 20000),
  add column if not exists elevation_gain_m integer check (elevation_gain_m between 0 and 10000),
  add column if not exists max_hr integer check (max_hr between 30 and 250),
  add column if not exists moving_min numeric(6, 1) check (moving_min > 0 and moving_min <= 1440),
  add column if not exists start_time time;
