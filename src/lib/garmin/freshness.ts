/** How fresh the Garmin numbers on the home screen are. Pure (tested). */
import { addDays, todayIn } from "@/lib/dates";

export interface FreshnessRow {
  entry_date: string;
  source: string;
  updated_at: string;
  device_synced_at: string | null;
}

export type GarminFreshness =
  | { kind: "none" }
  /** at = when the watch last synced (device) or, if unknown, when Visely fetched the data. */
  | { kind: "today"; at: string; device: boolean; yesterdayIncomplete: false }
  | { kind: "older"; at: string; device: boolean; yesterdayIncomplete: boolean };

/**
 * rows: daily_health of yesterday and today. Garmin's data only changes when
 * the watch syncs with the phone, so the latest sync time tells whether today
 * has anything yet and whether yesterday was synced after midnight.
 */
export function garminFreshness(rows: FreshnessRow[], today: string, timeZone: string): GarminFreshness {
  const garmin = rows.filter((r) => r.source === "garmin");
  if (!garmin.length) return { kind: "none" };
  const device = garmin.map((r) => r.device_synced_at).filter((v): v is string => !!v);
  const at = (device.length ? device : garmin.map((r) => r.updated_at)).reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
  const day = todayIn(timeZone, new Date(at));
  if (day >= today) return { kind: "today", at, device: device.length > 0, yesterdayIncomplete: false };
  // Only a known watch sync before today means yesterday may miss the evening.
  return { kind: "older", at, device: device.length > 0, yesterdayIncomplete: device.length > 0 && day <= addDays(today, -1) };
}

/** "05:10", "gestern 18:40" or "28.11. 18:40" in the user's time zone. */
export function formatSyncTime(at: string, today: string, timeZone: string, locale: string, yesterdayWord: string): string {
  const d = new Date(at);
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  const day = todayIn(timeZone, d);
  if (day === today) return time;
  if (day === addDays(today, -1)) return `${yesterdayWord} ${time}`;
  return `${new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "numeric" }).format(d)} ${time}`;
}
