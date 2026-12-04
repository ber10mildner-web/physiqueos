/**
 * Phone side of the Apple Health / Health Connect sync. Only does anything
 * inside the Visely app for iPhone/Android (Capacitor). In the browser and the
 * PWA, isNativeApp() is false and the plugin code is never loaded.
 */
import { buildPayload, type DevicePayload, type DevicePlatform, type RawDeviceData } from "./map";

/**
 * What Visely reads. Nothing is ever written to Apple Health / Health Connect.
 * Resting energy only on iPhone: Health Connect cannot add it up per day, and
 * Visely estimates it from the profile anyway. Keep in sync with the Android
 * permissions in scripts/native/configure.mjs.
 */
export const READ_TYPES = ["steps", "calories", "sleep", "restingHeartRate", "heartRateVariability", "weight", "workouts"] as const;
const readTypes = (platform: DevicePlatform) => (platform === "ios" ? [...READ_TYPES, "basalCalories" as const] : [...READ_TYPES]);

/** How many days back each sync reads. */
export const SYNC_DAYS = 7;

const CONNECTED_KEY = "visely.deviceHealth.connected";
const LAST_SYNC_KEY = "visely.deviceHealth.lastSync";

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}
const cap = (): CapacitorGlobal | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor);

/** True only inside the native Visely app (the Capacitor bridge is injected there). */
export function isNativeApp(): boolean {
  return cap()?.isNativePlatform?.() === true;
}

export function nativePlatform(): DevicePlatform | null {
  if (!isNativeApp()) return null;
  const p = cap()?.getPlatform?.();
  return p === "ios" || p === "android" ? p : null;
}

/**
 * The plugin is a Capacitor proxy that answers every property, including
 * `then`. Returned straight from an async function, `await` would treat it as
 * a promise and wait forever, so it is wrapped in an object.
 */
const loadPlugin = async () => ({ Health: (await import("@capgo/capacitor-health")).Health });

export async function healthAvailable(): Promise<{ available: boolean; reason?: string }> {
  if (!isNativeApp()) return { available: false, reason: "web" };
  try {
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000));
    const r = await Promise.race([(await loadPlugin()).Health.isAvailable(), timeout]);
    return { available: r.available, reason: r.reason };
  } catch (e) {
    return { available: false, reason: e instanceof Error ? e.message : String(e) };
  }
}

/** Shows the system permission sheet. Returns the types the user allowed (Android reports this; iOS never says what was denied). */
export async function requestHealthAccess(): Promise<string[]> {
  const res = await (await loadPlugin()).Health.requestAuthorization({ read: readTypes(nativePlatform() ?? "android") });
  localStorage.setItem(CONNECTED_KEY, "1");
  return res.readAuthorized;
}

export function isConnected(): boolean {
  return typeof localStorage !== "undefined" && localStorage.getItem(CONNECTED_KEY) === "1";
}

export function disconnect(): void {
  localStorage.removeItem(CONNECTED_KEY);
  localStorage.removeItem(LAST_SYNC_KEY);
}

export function lastSync(): Date | null {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem(LAST_SYNC_KEY) : null;
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

export function markSynced(): void {
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
}

/** Android: opens Health Connect, where the user manages permissions (or installs it on Android 13 and older). */
export async function openHealthSettings(): Promise<void> {
  await (await loadPlugin()).Health.openHealthConnectSettings();
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Reads the last `days` days from the phone. A type the user did not allow
 * simply comes back empty, so each read fails on its own without stopping the rest.
 */
export async function readDeviceData(days = SYNC_DAYS): Promise<DevicePayload | null> {
  const platform = nativePlatform();
  if (!platform) return null;
  const { Health } = await loadPlugin();
  const now = new Date();
  const from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
  // Sleep that started the evening before the first day still counts for that day.
  const sleepFrom = new Date(from.getTime() - 12 * 3600_000);
  const range = { startDate: from.toISOString(), endDate: now.toISOString() };
  const safe = async <T>(p: Promise<T>, empty: T): Promise<T> => {
    try {
      return await p;
    } catch {
      return empty;
    }
  };
  const agg = (dataType: "steps" | "calories" | "basalCalories") =>
    safe(
      Health.queryAggregated({ dataType, ...range, bucket: "day", aggregation: "sum" }).then((r) => r.samples),
      [],
    );
  const samples = (dataType: "sleep" | "restingHeartRate" | "heartRateVariability" | "weight", startDate = range.startDate) =>
    safe(
      Health.readSamples({ dataType, startDate, endDate: range.endDate, limit: 1000, ascending: true }).then((r) => r.samples),
      [],
    );

  const [steps, activeKcal, basalKcal, sleep, restingHr, hrv, weight, workouts] = await Promise.all([
    agg("steps"),
    agg("calories"),
    platform === "ios" ? agg("basalCalories") : Promise.resolve([]),
    samples("sleep", sleepFrom.toISOString()),
    samples("restingHeartRate"),
    samples("heartRateVariability"),
    samples("weight"),
    safe(
      Health.queryWorkouts({ ...range, limit: 200, ascending: true }).then((r) => r.workouts),
      [],
    ),
  ]);
  const raw: RawDeviceData = { steps, activeKcal, basalKcal, sleep, restingHr, hrv, weight, workouts };
  const today = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return buildPayload(platform, raw, today);
}
