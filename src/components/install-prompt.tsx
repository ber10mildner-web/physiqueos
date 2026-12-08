"use client";
import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Logo } from "./logo";
import { cx } from "./ui";

/** Chrome's install event (not in the TS DOM types yet). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISSED_KEY = "visely.install.dismissedAt";
/** After closing the hint it stays away this long. */
const SNOOZE_DAYS = 30;

type Mode = "prompt" | "ios" | null;

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function isNativeShell(): boolean {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}

/** iPhone/iPad Safari: no install prompt API, only "Share -> Add to Home Screen". */
function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Other iOS browsers (Chrome, Firefox, Edge …) hide "Add to Home Screen" in different menus.
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
}

function recentlyDismissed(): boolean {
  const at = Number(localStorage.getItem(DISMISSED_KEY) ?? 0);
  return at > 0 && Date.now() - at < SNOOZE_DAYS * 86_400_000;
}

/**
 * Small "Install Visely" card. On Android/Chrome it opens the browser's own
 * install dialog (Chrome may also show its native mini-infobar at the top, which
 * is left alone). On iPhone Safari it explains "Share -> Add to Home Screen".
 * Hidden in the installed app, in the native shell and for 30 days after closing.
 */
export function InstallPrompt({ aboveNav = false }: { aboveNav?: boolean }) {
  const { t } = useI18n();
  const ti = t.install;
  const [mode, setMode] = useState<Mode>(null);
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Chrome only offers installing once a service worker with a fetch handler
    // controls the site, so register it already on the login page.
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    if (isStandalone() || isNativeShell() || recentlyDismissed()) return;
    const onPrompt = (e: Event) => {
      // No preventDefault: Chrome keeps showing its own mini-infobar as well.
      setEvent(e as BeforeInstallPromptEvent);
      setMode("prompt");
    };
    const onInstalled = () => setMode(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isIosSafari()) timer = setTimeout(() => setMode("ios"), aboveNav ? 3000 : 800);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (timer) clearTimeout(timer);
    };
  }, [aboveNav]);

  if (!mode) return null;

  const close = () => {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setMode(null);
  };
  const install = async () => {
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    setEvent(null);
    if (outcome === "accepted") setMode(null);
    else close();
  };

  return (
    <div
      className={cx(
        "pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-3",
        aboveNav ? "bottom-[calc(4.25rem+env(safe-area-inset-bottom))]" : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
      )}
    >
      <div role="dialog" aria-label={ti.title} className="pointer-events-auto w-full max-w-sm animate-fade-up rounded-2xl border border-line bg-surface-2/95 p-3 shadow-xl backdrop-blur">
        <div className="flex items-center gap-3">
          <Logo className="size-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{ti.title}</p>
            <p className="text-xs text-muted">{mode === "ios" ? ti.iosLead : ti.lead}</p>
          </div>
          {mode === "prompt" && (
            <button type="button" onClick={install} className="flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-sm font-semibold text-accent-ink">
              <Download className="size-4" />
              {ti.install}
            </button>
          )}
          <button type="button" onClick={close} aria-label={ti.close} className="-mr-1 shrink-0 rounded-full p-1.5 text-muted hover:text-text">
            <X className="size-4" />
          </button>
        </div>
        {mode === "ios" && (
          <ol className="mt-2.5 space-y-1.5 border-t border-line pt-2.5 text-sm">
            <li className="flex items-center gap-2">
              <span className="text-muted">1.</span> {ti.iosStep1}
              <Share className="size-4 text-accent" aria-hidden="true" />
            </li>
            <li className="flex items-center gap-2">
              <span className="text-muted">2.</span> {ti.iosStep2}
              <SquarePlus className="size-4 text-accent" aria-hidden="true" />
            </li>
          </ol>
        )}
      </div>
    </div>
  );
}
