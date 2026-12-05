import type { CardioActivity } from "@/lib/data/types";

/** The few fields of a Strava SummaryActivity Visely uses (GET /athlete/activities). */
export interface StravaSummary {
  id: number;
  name: string;
  sport_type?: string;
  type?: string;
  start_date_local: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  total_elevation_gain?: number;
  average_speed?: number;
  has_heartrate?: boolean;
  average_heartrate?: number;
  max_heartrate?: number;
  external_id?: string | null;
  map?: { summary_polyline?: string | null } | null;
}

/** What the route card shows. Never stored: built from a live Strava response. */
export interface StravaOverview {
  id: number;
  name: string;
  activity: CardioActivity;
  startTime: string | null;
  polyline: string | null;
  distanceKm: number | null;
  movingMin: number;
  elevationM: number | null;
  avgHr: number | null;
  maxHr: number | null;
  avgSpeedKmh: number | null;
  /** Recorded on a Garmin device (Strava policy: Garmin-sourced data needs Garmin attribution). */
  fromGarmin: boolean;
}

const SPORT_MAP: [RegExp, CardioActivity][] = [
  [/run/i, "run"],
  [/ride|bike|cycl|velomobile|handcycle/i, "bike"],
  [/hike/i, "hike"],
  [/walk/i, "walk"],
  [/swim/i, "swim"],
  [/row/i, "row"],
  [/elliptical/i, "elliptical"],
  [/stair/i, "stairs"],
];

export function mapSportType(sport: string | undefined): CardioActivity {
  return SPORT_MAP.find(([re]) => re.test(sport ?? ""))?.[1] ?? "other";
}

export function toOverview(a: StravaSummary): StravaOverview {
  const local = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(a.start_date_local);
  return {
    id: a.id,
    name: a.name.slice(0, 200),
    activity: mapSportType(a.sport_type ?? a.type),
    startTime: local ? local[1] : null,
    polyline: a.map?.summary_polyline || null,
    distanceKm: a.distance > 0 ? Math.round(a.distance / 10) / 100 : null,
    movingMin: Math.round((a.moving_time / 60) * 10) / 10,
    elevationM: a.total_elevation_gain && a.total_elevation_gain > 0 ? Math.round(a.total_elevation_gain) : null,
    avgHr: a.has_heartrate && a.average_heartrate ? Math.round(a.average_heartrate) : null,
    maxHr: a.has_heartrate && a.max_heartrate ? Math.round(a.max_heartrate) : null,
    avgSpeedKmh: a.average_speed && a.average_speed > 0 ? Math.round(a.average_speed * 36) / 10 : null,
    fromGarmin: /^garmin/i.test(a.external_id ?? ""),
  };
}

interface SessionLike {
  session_date: string;
  activity: CardioActivity;
  duration_min: number;
  distance_km: number | null;
  source: string;
  source_id?: string | null;
}

/**
 * Finds the Strava activity that is the same workout as a Visely session (Garmin,
 * phone, manual or Claude entry). Same local day required; a Garmin activity id in
 * Strava's external_id is an exact match; otherwise the closest by duration (and
 * distance when both have one) within a tolerance, preferring the same sport.
 * Pure (tested).
 */
export function matchActivity(session: SessionLike, activities: StravaSummary[]): StravaSummary | null {
  const sameDay = activities.filter((a) => a.start_date_local.slice(0, 10) === session.session_date);
  if (session.source === "garmin" && session.source_id) {
    const exact = sameDay.find((a) => (a.external_id ?? "").includes(session.source_id!));
    if (exact) return exact;
  }
  let best: { a: StravaSummary; score: number } | null = null;
  for (const a of sameDay) {
    // Visely durations are usually total time (watch) but may be moving time: take the closer one.
    const min = Math.min(Math.abs(a.elapsed_time / 60 - session.duration_min), Math.abs(a.moving_time / 60 - session.duration_min));
    const durTol = Math.max(5, session.duration_min * 0.2);
    if (min > durTol) continue;
    let score = min / durTol;
    if (session.distance_km && a.distance > 0) {
      const dDiff = Math.abs(a.distance / 1000 - session.distance_km) / session.distance_km;
      if (dDiff > 0.15) continue;
      score += dDiff;
    }
    if (mapSportType(a.sport_type ?? a.type) !== session.activity) score += 0.6;
    if (!best || score < best.score) best = { a, score };
  }
  return best?.a ?? null;
}

/** Activities where a route on a map makes sense (outdoors); for the rest Visely doesn't ask Strava at all. */
export const ROUTE_ACTIVITIES: CardioActivity[] = ["run", "bike", "walk", "hike", "swim", "row", "other"];
