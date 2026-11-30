import { describe, expect, it } from "vitest";
import { formatSyncTime, garminFreshness } from "./freshness";

const tz = "Europe/Berlin";
const row = (entry_date: string, device_synced_at: string | null, updated_at = "2026-11-30T05:30:00Z", source = "garmin") => ({ entry_date, source, updated_at, device_synced_at });

describe("garminFreshness", () => {
  it("is none without Garmin rows", () => {
    expect(garminFreshness([row("2026-11-30", null, undefined, "manual")], "2026-11-30", tz)).toEqual({ kind: "none" });
  });
  it("uses the latest watch sync", () => {
    const f = garminFreshness([row("2026-11-29", "2026-11-29T20:00:00Z"), row("2026-11-30", "2026-11-30T04:10:00Z")], "2026-11-30", tz);
    expect(f).toMatchObject({ kind: "today", at: "2026-11-30T04:10:00Z", device: true });
  });
  it("flags yesterday as incomplete when the watch last synced before midnight", () => {
    const f = garminFreshness([row("2026-11-29", "2026-11-29T17:40:00Z")], "2026-11-30", tz);
    expect(f).toMatchObject({ kind: "older", yesterdayIncomplete: true });
  });
  it("counts 23:30 UTC as the next day in Berlin", () => {
    expect(garminFreshness([row("2026-11-29", "2026-11-29T23:30:00Z")], "2026-11-30", tz).kind).toBe("today");
  });
  it("falls back to the fetch time without a device time and does not warn", () => {
    const f = garminFreshness([row("2026-11-29", null, "2026-11-29T06:30:00Z")], "2026-11-30", tz);
    expect(f).toEqual({ kind: "older", at: "2026-11-29T06:30:00Z", device: false, yesterdayIncomplete: false });
  });
});

describe("formatSyncTime", () => {
  it("formats today, yesterday and older", () => {
    expect(formatSyncTime("2026-11-30T04:10:00Z", "2026-11-30", tz, "de-DE", "gestern")).toBe("05:10");
    expect(formatSyncTime("2026-11-29T17:40:00Z", "2026-11-30", tz, "de-DE", "gestern")).toBe("gestern 18:40");
    expect(formatSyncTime("2026-11-27T17:40:00Z", "2026-11-30", tz, "de-DE", "gestern")).toBe("27.11. 18:40");
  });
});
