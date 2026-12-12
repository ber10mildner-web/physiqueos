"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Compass, Mic, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { TOUR_PARAM, TOUR_SNOOZE_KEY, TOUR_STEPS, TOUR_STEPS_SPORT, trainingVariant } from "@/lib/tour";
import type { SportType } from "@/lib/sport";
import { finishTour } from "@/app/(app)/tour-actions";
import { Button, buttonClass, cx } from "./ui";

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 4;

/**
 * Short guided tour over the real app: dims the screen and points at one tab of
 * the bottom bar per step. Starts by itself on the first visit of the start page
 * (after the splash) and again from Profile -> Help (?tour=1). Finishing or
 * skipping stores tour_done_at for the user. "Später" only hides it for this
 * app session (sessionStorage), so it comes back the next time the app is opened.
 */
export function AppTour({ autoStart, sportType, nutrition = true }: { autoStart: boolean; sportType: SportType | null; nutrition?: boolean }) {
  const steps = nutrition ? TOUR_STEPS : TOUR_STEPS_SPORT;
  const count = steps.length;
  const { t } = useI18n();
  const tt = t.tour;
  const [open, setOpen] = useState(false);
  // started by itself (not from the replay link): only then "Später" makes sense
  const [auto, setAuto] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [, start] = useTransition();

  const params = useSearchParams();
  const router = useRouter();
  const replay = params.get(TOUR_PARAM) === "1";

  // Start: replay link (?tour=1) or first visit; on the first visit wait for the splash to fade out.
  useEffect(() => {
    if (!replay && !autoStart) return;
    if (!replay && snoozed()) return;
    const splash = !replay && !document.documentElement.classList.contains("no-splash");
    const id = window.setTimeout(() => {
      setStep(0);
      setAuto(!replay);
      setOpen(true);
      // drop ?tour=1 so a reload doesn't start it again
      if (replay) router.replace("/", { scroll: false });
    }, splash ? 1900 : 300);
    return () => window.clearTimeout(id);
  }, [autoStart, replay, router]);

  const current = steps[step];
  const last = step === count - 1;

  const measure = useCallback(() => {
    const target = current.target ? document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`) : null;
    if (!target) return setRect(null);
    const r = target.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [current]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure]);

  const close = useCallback(() => {
    setOpen(false);
    start(() => finishTour());
  }, []);

  const later = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(TOUR_SNOOZE_KEY, "1");
    } catch {
      // private mode without storage: it simply shows again on the next visit of the start page
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setStep((s) => Math.min(s + 1, count - 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(s - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, close, count]);

  if (!open) return null;

  const key = current.key;
  const title = key === "training" ? tt.training.title : tt[key].title;
  const text = key === "training" ? tt.training[trainingVariant(sportType)] : tt[key].text;
  // Card sits just above the highlighted tab, else in the middle of the screen.
  const cardBottom = rect ? `calc(100dvh - ${rect.top - PAD}px + 14px)` : undefined;
  const arrowLeft = rect ? rect.left + rect.width / 2 : 0;

  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={tt.dialog}>
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl ring-2 ring-accent transition-all duration-300 ease-out"
          style={{
            top: rect.top - PAD,
            left: rect.left + PAD,
            width: rect.width - PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.62)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-black/60 transition-colors" />
      )}

      <div className={cx("fixed inset-x-0 px-4", rect ? "" : "top-1/2 -translate-y-1/2")} style={rect ? { bottom: cardBottom } : undefined}>
        <div key={step} className="relative mx-auto max-w-md animate-fade-up rounded-3xl border border-line bg-surface p-5 shadow-2xl">
          <button type="button" onClick={close} className="absolute top-3 right-3 rounded-full p-2 text-faint hover:text-muted" aria-label={tt.skip}>
            <X className="size-4" />
          </button>
          <div className="mb-3 flex items-center gap-1.5" aria-label={fmt(tt.step, { n: step + 1, total: count })}>
            {steps.map((s, i) => (
              <span key={s.key} className={cx("h-1.5 rounded-full transition-all", i === step ? "w-5 bg-accent" : "w-1.5", i < step ? "bg-accent/50" : i > step && "bg-surface-3")} />
            ))}
          </div>
          <h2 className="flex items-center gap-2 pr-6 text-lg font-semibold tracking-tight">
            {key === "intro" && <Compass className="size-5 text-accent" />}
            {key === "claude" && <Sparkles className="size-5 text-[#d97757]" />}
            {title}
          </h2>
          <p className="mt-1.5 text-[15px] leading-snug text-muted" aria-live="polite">
            {text}
          </p>
          {key === "claude" && (
            <p className="mt-2 flex gap-2 rounded-2xl bg-surface-2 px-3 py-2 text-sm text-muted">
              <Mic className="mt-0.5 size-4 shrink-0 text-[#d97757]" /> {tt.claude.voice}
            </p>
          )}

          <div className="mt-4 flex items-center gap-2">
            {step === 0 ? (
              <Button type="button" variant="ghost" size="sm" onClick={close}>
                {tt.skip}
              </Button>
            ) : (
              <Button type="button" variant="ghost" size="sm" onClick={() => setStep(step - 1)}>
                {tt.back}
              </Button>
            )}
            <span className="flex-1" />
            {last ? (
              <>
                <Button type="button" variant="ghost" size="sm" onClick={close}>
                  {tt.done}
                </Button>
                <Link href="/settings/connect" onClick={close} className={buttonClass("primary", "sm")}>
                  {tt.connect}
                </Link>
              </>
            ) : (
              <>
                {step === 0 && auto && (
                  <Button type="button" variant="ghost" size="sm" onClick={later}>
                    {tt.later}
                  </Button>
                )}
                <Button type="button" size="sm" onClick={() => setStep(step + 1)}>
                  {step === 0 ? tt.start : tt.next}
                </Button>
              </>
            )}
          </div>
        </div>
        {rect && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 size-3 rotate-45 border-r border-b border-line bg-surface"
            style={{ left: arrowLeft - 6 }}
          />
        )}
      </div>
    </div>
  );
}

function snoozed(): boolean {
  try {
    return sessionStorage.getItem(TOUR_SNOOZE_KEY) === "1";
  } catch {
    return false;
  }
}
