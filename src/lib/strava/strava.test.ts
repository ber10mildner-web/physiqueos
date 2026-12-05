import { describe, expect, it } from "vitest";
import { decodePolyline, routePath } from "@/lib/route/polyline";
import { mapSportType, matchActivity, toOverview, type StravaSummary } from "./activity";

const act = (o: Partial<StravaSummary>): StravaSummary => ({
  id: 1,
  name: "Morgenlauf",
  sport_type: "Run",
  start_date_local: "2026-12-04T07:15:00Z",
  distance: 8000,
  moving_time: 2400,
  elapsed_time: 2520,
  ...o,
});

describe("polyline", () => {
  it("decodes Google's reference example", () => {
    expect(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]);
  });
  it("stops cleanly on broken input", () => {
    expect(decodePolyline("_p~iF")).toEqual([]);
    expect(decodePolyline("")).toEqual([]);
  });
  it("fits the route into the box", () => {
    const p = routePath(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@"), 320, 180, 20)!;
    const nums = p.d.match(/-?[\d.]+/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(19.9);
    expect(Math.max(...nums)).toBeLessThanOrEqual(300.1);
    expect(p.d.startsWith("M")).toBe(true);
    expect(routePath([[1, 1]], 320, 180)).toBeNull();
  });
});

describe("strava activities", () => {
  it("maps sport types", () => {
    expect(mapSportType("TrailRun")).toBe("run");
    expect(mapSportType("GravelRide")).toBe("bike");
    expect(mapSportType("Hike")).toBe("hike");
    expect(mapSportType("Walk")).toBe("walk");
    expect(mapSportType("Yoga")).toBe("other");
  });

  it("builds the overview", () => {
    const o = toOverview(
      act({
        total_elevation_gain: 84.4,
        has_heartrate: true,
        average_heartrate: 151.6,
        max_heartrate: 178,
        average_speed: 3.33,
        external_id: "garmin_ping_123",
        map: { summary_polyline: "abc" },
      }),
    );
    expect(o).toMatchObject({
      distanceKm: 8,
      movingMin: 40,
      elevationM: 84,
      avgHr: 152,
      maxHr: 178,
      avgSpeedKmh: 12,
      startTime: "07:15",
      fromGarmin: true,
      polyline: "abc",
      activity: "run",
    });
    expect(toOverview(act({ has_heartrate: false, average_heartrate: 150 })).avgHr).toBeNull();
  });

  const session = { session_date: "2026-12-04", activity: "run" as const, duration_min: 42, distance_km: 8.02, source: "garmin", source_id: "999" };

  it("matches the same run from Garmin by duration and distance", () => {
    const other = act({ id: 2, sport_type: "Ride", distance: 30000, moving_time: 4000, elapsed_time: 4200 });
    expect(matchActivity(session, [other, act({})])?.id).toBe(1);
  });
  it("prefers the exact Garmin activity id", () => {
    const a = act({ id: 3, external_id: "garmin_ping_999", moving_time: 2000, elapsed_time: 2100 });
    expect(matchActivity(session, [act({}), a])?.id).toBe(3);
  });
  it("needs the same day and a close duration", () => {
    expect(matchActivity(session, [act({ start_date_local: "2026-12-03T07:15:00Z" })])).toBeNull();
    expect(matchActivity(session, [act({ moving_time: 5400, elapsed_time: 5600 })])).toBeNull();
    expect(matchActivity(session, [act({ distance: 12000 })])).toBeNull();
  });
  it("works for manual entries without distance", () => {
    expect(matchActivity({ ...session, source: "manual", source_id: null, distance_km: null, duration_min: 38 }, [act({})])?.id).toBe(1);
  });
});
