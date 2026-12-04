/**
 * Pure mapping of Apple Health (HealthKit) and Health Connect data, as the
 * @capgo/capacitor-health plugin returns it, to Visely rows. Used on the phone
 * (to build the upload) and on the server (to check and merge it), so nothing
 * here may import server-only code.
 */
import type { CardioActivity } from "@/lib/data/types";

export type DevicePlatform = "ios" | "android";
export type DeviceSource = "apple_health" | "health_connect";

export const sourceFor = (platform: DevicePlatform): DeviceSource => (platform === "ios" ? "apple_health" : "health_connect");

/** Minimal shapes of the plugin's results (kept local so the server needs no plugin types). */
export interface Sample {
  value: number;
  startDate: string;
  endDate: string;
  sourceId?: string;
  sourceName?: string;
  sleepState?: string;
}
export interface Bucket {
  startDate: string;
  value: number;
}
export interface Workout {
  workoutType: string;
  duration: number;
  totalEnergyBurned?: number;
  totalDistance?: number;
  startDate: string;
  sourceName?: string;
  platformId?: string;
}

export interface DeviceDay {
  date: string;
  steps?: number;
  sleep_minutes?: number;
  resting_hr?: number;
  hrv_ms?: number;
  active_kcal?: number;
  bmr_kcal?: number;
}
export interface DeviceWorkout {
  date: string;
  activity: CardioActivity;
  duration_min: number;
  distance_km: number | null;
  kcal: number | null;
  notes: string | null;
  source_id: string;
}
export interface DeviceWeight {
  date: string;
  weight_kg: number;
}
export interface DevicePayload {
  platform: DevicePlatform;
  days: DeviceDay[];
  workouts: DeviceWorkout[];
  weights: DeviceWeight[];
}

const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** Rounded value inside [min, max], otherwise undefined (implausible values are dropped, not clamped). */
const within = (v: number | null | undefined, min: number, max: number) => (fin(v) && Math.round(v) >= min && Math.round(v) <= max ? Math.round(v) : undefined);

/** Calendar day (YYYY-MM-DD) of an ISO timestamp in the given time zone (default: the phone's). */
export function dayOf(iso: string, timeZone?: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Daily buckets (queryAggregated with bucket "day") → value per day. */
export function bucketsByDay(buckets: Bucket[], timeZone?: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const b of buckets) {
    const day = dayOf(b.startDate, timeZone);
    if (day && fin(b.value)) out.set(day, (out.get(day) ?? 0) + b.value);
  }
  return out;
}

const ASLEEP = new Set(["asleep", "rem", "deep", "light"]);

/**
 * Minutes asleep per night, counted on the day the person woke up. When a watch
 * and the phone both record the same night, only the source with the most sleep
 * counts, so the night is not added up twice.
 */
export function sleepByDay(samples: Sample[], timeZone?: string): Map<string, number> {
  const perSource = new Map<string, Map<string, number>>();
  for (const s of samples) {
    if (s.sleepState && !ASLEEP.has(s.sleepState)) continue;
    const day = dayOf(s.endDate, timeZone);
    const ms = new Date(s.endDate).getTime() - new Date(s.startDate).getTime();
    if (!day || !(ms > 0)) continue;
    const src = s.sourceId || s.sourceName || "?";
    const days = perSource.get(day) ?? new Map<string, number>();
    days.set(src, (days.get(src) ?? 0) + ms / 60000);
    perSource.set(day, days);
  }
  const out = new Map<string, number>();
  for (const [day, sources] of perSource) out.set(day, Math.max(...sources.values()));
  return out;
}

/** Average of point samples (resting heart rate, HRV) per day. */
export function averageByDay(samples: Sample[], timeZone?: string): Map<string, number> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const s of samples) {
    const day = dayOf(s.startDate, timeZone);
    if (!day || !fin(s.value)) continue;
    const a = acc.get(day) ?? { sum: 0, n: 0 };
    a.sum += s.value;
    a.n += 1;
    acc.set(day, a);
  }
  return new Map([...acc].map(([d, a]) => [d, a.sum / a.n]));
}

/** The last value of each day (body weight: the latest weigh-in counts). */
export function lastByDay(samples: Sample[], timeZone?: string): Map<string, number> {
  const out = new Map<string, { at: number; v: number }>();
  for (const s of samples) {
    const day = dayOf(s.startDate, timeZone);
    const at = new Date(s.startDate).getTime();
    if (!day || !fin(s.value)) continue;
    const prev = out.get(day);
    if (!prev || at >= prev.at) out.set(day, { at, v: s.value });
  }
  return new Map([...out].map(([d, x]) => [d, x.v]));
}

export interface RawDeviceData {
  steps: Bucket[];
  activeKcal: Bucket[];
  basalKcal: Bucket[];
  sleep: Sample[];
  restingHr: Sample[];
  hrv: Sample[];
  weight: Sample[];
  workouts: Workout[];
}

/**
 * Builds the upload from what the phone returned. `today` is excluded for
 * resting energy, because the phone only reports it up to now (Visely scales
 * the day's resting energy itself).
 */
export function buildPayload(platform: DevicePlatform, raw: RawDeviceData, today: string, timeZone?: string): DevicePayload {
  const steps = bucketsByDay(raw.steps, timeZone);
  const active = bucketsByDay(raw.activeKcal, timeZone);
  const basal = bucketsByDay(raw.basalKcal, timeZone);
  const sleep = sleepByDay(raw.sleep, timeZone);
  const rhr = averageByDay(raw.restingHr, timeZone);
  const hrv = averageByDay(raw.hrv, timeZone);

  const dates = new Set([...steps.keys(), ...active.keys(), ...basal.keys(), ...sleep.keys(), ...rhr.keys(), ...hrv.keys()]);
  const days: DeviceDay[] = [];
  for (const date of [...dates].sort()) {
    if (date > today) continue;
    const day: DeviceDay = {
      date,
      steps: within(steps.get(date), 0, 200000),
      sleep_minutes: within(sleep.get(date), 1, 1440),
      resting_hr: within(rhr.get(date), 20, 200),
      hrv_ms: within(hrv.get(date), 1, 300),
      active_kcal: within(active.get(date), 0, 20000),
      bmr_kcal: date < today ? within(basal.get(date), 500, 6000) : undefined,
    };
    for (const k of Object.keys(day) as (keyof DeviceDay)[]) if (day[k] === undefined) delete day[k];
    if (Object.keys(day).length > 1) days.push(day);
  }

  const workouts = raw.workouts.map((w) => mapWorkout(w, timeZone)).filter((w): w is DeviceWorkout => w !== null && w.date <= today);
  const weights: DeviceWeight[] = [...lastByDay(raw.weight, timeZone)]
    .filter(([date, kg]) => date <= today && kg >= 20 && kg <= 400)
    .map(([date, kg]) => ({ date, weight_kg: Math.round(kg * 100) / 100 }));
  return { platform, days, workouts, weights };
}

const ACTIVITY_MAP: [RegExp, CardioActivity][] = [
  [/run|trackandfield/i, "run"],
  [/cycl|biking|handcycling/i, "bike"],
  [/hik|snowshoe/i, "hike"],
  [/walk/i, "walk"],
  [/rowing/i, "row"],
  [/swim/i, "swim"],
  [/elliptical/i, "elliptical"],
  [/stair|steptraining/i, "stairs"],
];
/** Strength and mind/body sessions are logged in Visely's own training log or are not cardio. */
const SKIP = /strength|weightlifting|calisthenics|coretraining|crosstraining|benchpress|deadlift|squat|lunge|plank|curl|raise|extension|press|pulldown|crunch|situp|yoga|pilates|barre|flexibility|stretching|mindandbody|meditation|breathing|taichi|cooldown|preparationandrecovery|transition/i;

export function mapWorkout(w: Workout, timeZone?: string): DeviceWorkout | null {
  const date = dayOf(w.startDate, timeZone);
  if (!date || !fin(w.duration) || w.duration < 60 || SKIP.test(w.workoutType ?? "")) return null;
  const minutes = Math.round((w.duration / 60) * 10) / 10;
  if (minutes > 1440) return null;
  const dist = fin(w.totalDistance) && w.totalDistance > 0 ? Math.round(w.totalDistance / 10) / 100 : null;
  return {
    date,
    activity: ACTIVITY_MAP.find(([re]) => re.test(w.workoutType ?? ""))?.[1] ?? "other",
    duration_min: minutes,
    distance_km: dist !== null && dist <= 1000 ? dist : null,
    kcal: within(w.totalEnergyBurned, 0, 10000) ?? null,
    notes: w.sourceName ? w.sourceName.slice(0, 200) : null,
    source_id: (w.platformId || `${w.startDate}|${w.workoutType}`).slice(0, 100),
  };
}

// ---------------------------------------------------------------------------
// Server side: merging with what is already saved
// ---------------------------------------------------------------------------

export type HealthField = "steps" | "sleep_minutes" | "resting_hr" | "hrv_ms" | "active_kcal" | "bmr_kcal";
export const HEALTH_FIELDS: HealthField[] = ["steps", "sleep_minutes", "resting_hr", "hrv_ms", "active_kcal", "bmr_kcal"];

export type ExistingDay = { source: string } & Partial<Record<HealthField, number | null>>;

/**
 * Which values of a phone day to save. Rows from the same phone source are
 * updated. Rows from anywhere else (typed in, Claude, Garmin) keep their values:
 * the phone only fills the gaps. Returns null when there is nothing to write.
 */
export function mergeDay(existing: ExistingDay | null, incoming: DeviceDay, source: DeviceSource): { values: Partial<Record<HealthField, number>>; source: string } | null {
  const values: Partial<Record<HealthField, number>> = {};
  for (const f of HEALTH_FIELDS) {
    const v = incoming[f];
    if (v === undefined) continue;
    if (!existing || existing.source === source || existing[f] === null || existing[f] === undefined) {
      if (existing?.[f] !== v) values[f] = v;
    }
  }
  if (Object.keys(values).length === 0) return null;
  return { values, source: existing?.source ?? source };
}

export interface ExistingCardio {
  session_date: string;
  activity: string;
  duration_min: number;
  source: string;
  source_id: string | null;
}

/**
 * True when the same workout is already saved from another source, e.g. a run
 * that came in through the Garmin sync and that Garmin Connect also copied to
 * Apple Health: same day, same kind, duration within 10 % (at least 3 minutes).
 */
export function isDuplicateWorkout(w: DeviceWorkout, existing: ExistingCardio[], source: DeviceSource): boolean {
  return existing.some(
    (e) =>
      e.source !== source &&
      e.session_date === w.date &&
      (e.activity === w.activity || e.activity === "other" || w.activity === "other") &&
      Math.abs(Number(e.duration_min) - w.duration_min) <= Math.max(3, w.duration_min * 0.1),
  );
}

/** Short label for imported rows (brand names, the same in every language). */
export const SOURCE_LABELS: Record<string, string> = { garmin: "Garmin", apple_health: "Apple Health", health_connect: "Health Connect", strava: "Strava" };
