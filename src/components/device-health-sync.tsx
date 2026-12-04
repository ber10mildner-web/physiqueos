"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isConnected, isNativeApp, lastSync, markSynced, readDeviceData } from "@/lib/device-health/native";
import { saveDeviceHealth } from "@/app/(app)/settings/health/actions";
import type { DeviceSyncResult } from "@/lib/device-health/save";

/** Automatic syncs happen at most this often. */
const MIN_GAP_MS = 30 * 60_000;
let running: Promise<DeviceSyncResult | null> | null = null;

/**
 * Reads the last days from Apple Health / Health Connect and saves them.
 * Returns null when there is nothing to do (browser, not connected, too soon).
 */
export function syncDeviceHealth(force = false): Promise<DeviceSyncResult | null> {
  if (!isNativeApp() || !isConnected()) return Promise.resolve(null);
  const last = lastSync();
  if (!force && last && Date.now() - last.getTime() < MIN_GAP_MS) return Promise.resolve(null);
  running ??= (async () => {
    try {
      const payload = await readDeviceData();
      if (!payload) return null;
      const res = await saveDeviceHealth(payload);
      if (res.ok) markSynced();
      return res;
    } catch (e) {
      return { ok: false, days: 0, workouts: 0, weights: 0, error: e instanceof Error ? e.message : String(e) };
    } finally {
      running = null;
    }
  })();
  return running;
}

/** In the Visely app: syncs health data when the app opens or comes back to the foreground. Does nothing in the browser. */
export function DeviceHealthSync() {
  const router = useRouter();
  useEffect(() => {
    if (!isNativeApp()) return;
    const run = async () => {
      const res = await syncDeviceHealth();
      if (res?.ok && res.days + res.workouts + res.weights > 0) router.refresh();
    };
    void run();
    const onVisible = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);
  return null;
}
