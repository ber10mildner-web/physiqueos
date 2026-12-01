"use client";
import { useEffect, useState, useTransition } from "react";
import { BellRing } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button, Notice, cx } from "@/components/ui";
import { savePushSubscription, sendTestSummary, setWeeklySummary } from "@/app/(app)/settings/weekly-actions";

type PushState = "unknown" | "unsupported" | "denied" | "ready" | "subscribed";

/** VAPID public key (base64url) → bytes for PushManager.subscribe. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  // The app registers /sw.js in production; register here too so it works right after install.
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/**
 * Switch for the weekly summary. On: Visely computes the week every Sunday evening
 * (no AI) and sends it as a push notification to this phone, if the phone allows it;
 * otherwise the summary appears on the start page on Sunday and Monday.
 */
export function WeeklySummaryToggle({ enabled, vapidKey }: { enabled: boolean; vapidKey: string }) {
  const { t } = useI18n();
  const [on, setOn] = useState(enabled);
  const [push, setPush] = useState<PushState>("unknown");
  const [msg, setMsg] = useState<null | "error" | "testSent" | "testNoDevice">(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    // Read the phone's current push state once (browser API, async).
    void (async () => {
      if (!pushSupported() || !vapidKey) return setPush("unsupported");
      if (Notification.permission === "denied") return setPush("denied");
      const reg = await registration();
      const sub = await reg?.pushManager.getSubscription();
      setPush(sub ? "subscribed" : "ready");
    })();
  }, [vapidKey]);

  const subscribe = async (): Promise<boolean> => {
    if (!pushSupported() || !vapidKey) return false;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setPush(permission === "denied" ? "denied" : "ready");
      return false;
    }
    const reg = await registration();
    if (!reg) return false;
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) }));
    const res = await savePushSubscription(sub.toJSON());
    setPush(res.ok ? "subscribed" : "ready");
    return res.ok;
  };

  const toggle = () =>
    start(async () => {
      setMsg(null);
      const next = !on;
      const res = await setWeeklySummary(next);
      if (!res.ok) return setMsg("error");
      setOn(next);
      if (next) {
        await subscribe().catch(() => false);
      } else {
        const reg = await registration().catch(() => null);
        await (await reg?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
        if (push === "subscribed") setPush("ready");
      }
    });

  return (
    <div className="space-y-3">
      <button type="button" role="switch" aria-checked={on} disabled={pending} onClick={toggle} className="flex w-full items-center gap-3 text-left">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-3">
          <BellRing className="size-5 text-accent" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{t.weekly.title}</span>
          <span className="block text-xs text-muted">{t.weekly.hint}</span>
        </span>
        <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-accent" : "bg-surface-3")}>
          <span className={cx("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
        </span>
      </button>
      {on && push === "subscribed" && <p className="text-xs text-muted">{t.weekly.pushOn}</p>}
      {on && push === "ready" && (
        <Button type="button" variant="secondary" size="sm" className="w-full" disabled={pending} onClick={() => start(async () => void (await subscribe().catch(() => false)))}>
          {t.weekly.allowPush}
        </Button>
      )}
      {on && push === "unsupported" && <p className="text-xs text-muted">{vapidKey ? t.weekly.pushUnsupported : t.weekly.pushNotSetUp}</p>}
      {on && push === "denied" && <p className="text-xs text-muted">{t.weekly.pushDenied}</p>}
      {on && push === "subscribed" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await sendTestSummary();
              setMsg(res.ok ? "testSent" : "testNoDevice");
            })
          }
        >
          {t.weekly.test}
        </Button>
      )}
      {msg === "testSent" && <Notice tone="success">{t.weekly.testSent}</Notice>}
      {msg === "testNoDevice" && <Notice tone="warn">{t.weekly.testNoDevice}</Notice>}
      {msg === "error" && <Notice tone="error">{t.common.error}</Notice>}
    </div>
  );
}
