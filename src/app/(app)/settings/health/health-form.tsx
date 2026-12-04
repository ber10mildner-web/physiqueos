"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { Button, Card, Notice } from "@/components/ui";
import { disconnect, healthAvailable, isConnected, lastSync, nativePlatform, openHealthSettings, requestHealthAccess } from "@/lib/device-health/native";
import { syncDeviceHealth } from "@/components/device-health-sync";
import { enableHealthDisplay } from "./actions";

type Msg = { tone: "error" | "success" | "info"; text: string } | null;

export function DeviceHealthPanel() {
  const { t, locale } = useI18n();
  const d = t.deviceHealth;
  const router = useRouter();
  // null = still checking (the native bridge only exists on the phone).
  const [state, setState] = useState<{ platform: "ios" | "android" | null; available: boolean; reason?: string; connected: boolean; last: Date | null } | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();

  const refresh = async () => {
    const platform = nativePlatform();
    const av = platform ? await healthAvailable() : { available: false };
    setState({ platform, available: av.available, reason: "reason" in av ? av.reason : undefined, connected: isConnected(), last: lastSync() });
  };
  useEffect(() => {
    // Reads browser-only state (bridge, localStorage) after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, []);

  const sync = () =>
    start(async () => {
      setMsg(null);
      const res = await syncDeviceHealth(true);
      if (!res) return;
      if (!res.ok) setMsg({ tone: "error", text: fmt(d.error, { error: res.error ?? "?" }) });
      else if (res.days + res.workouts + res.weights === 0) setMsg({ tone: "info", text: d.nothingNew });
      else {
        setMsg({ tone: "success", text: fmt(d.result, { days: res.days, workouts: res.workouts, weights: res.weights }) });
        router.refresh();
      }
      await refresh();
    });

  if (!state) return <Notice>{t.common.loading}</Notice>;
  if (!state.platform) return <Notice>{d.webOnly}</Notice>;
  if (!state.available)
    return (
      <Notice tone="warn">
        {state.platform === "android" ? d.unavailableAndroid : fmt(d.unavailable, { reason: state.reason ?? "?" })}
      </Notice>
    );

  return (
    <>
      <Card>
        {state.connected ? (
          <div className="space-y-3">
            <div>
              <div className="font-medium">✓ {d.connected}</div>
              <div className="text-sm text-muted">{state.last ? fmt(d.lastSync, { date: state.last.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) }) : d.neverSynced}</div>
              <div className="text-xs text-faint">{d.auto}</div>
            </div>
            {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
            <Button className="w-full" disabled={pending} onClick={sync}>
              {pending ? d.syncing : d.syncNow}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">{d.readOnly}</p>
            {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
            <Button
              className="w-full"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg(null);
                  try {
                    await requestHealthAccess();
                  } catch (e) {
                    setMsg({ tone: "error", text: fmt(d.error, { error: e instanceof Error ? e.message : String(e) }) });
                    return;
                  }
                  await enableHealthDisplay();
                  await refresh();
                  sync();
                })
              }
            >
              {pending ? d.connecting : d.connect}
            </Button>
          </div>
        )}
      </Card>
      <Card>
        <p className="text-sm text-muted">{d.rules}</p>
      </Card>
      {state.connected && (
        <div className="space-y-2">
          {state.platform === "android" ? (
            <Button variant="secondary" className="w-full" onClick={() => void openHealthSettings()}>
              {d.openSettings}
            </Button>
          ) : (
            <p className="px-1 text-xs text-faint">{d.iosPermissions}</p>
          )}
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              disconnect();
              setMsg({ tone: "info", text: d.disconnected });
              void refresh();
            }}
          >
            {d.disconnect}
          </Button>
        </div>
      )}
    </>
  );
}
