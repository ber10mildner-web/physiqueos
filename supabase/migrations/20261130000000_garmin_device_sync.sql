-- When the watch last synced with Garmin Connect (Garmin's lastSyncTimestampGMT),
-- so the home screen can say how fresh the burn numbers are.
alter table public.daily_health add column if not exists device_synced_at timestamptz;
