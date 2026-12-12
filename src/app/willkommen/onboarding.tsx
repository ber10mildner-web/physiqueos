"use client";
import { useState, useTransition } from "react";
import { BarChart3, Camera, ChevronLeft, ExternalLink, ScanBarcode, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { Button, Card, cx } from "@/components/ui";
import { QuickConnect } from "@/components/claude-connect";
import { WeeklySummaryToggle } from "@/components/weekly-summary-toggle";
import { finishOnboarding } from "./actions";
import { AboutYou } from "./about-you";
import type { Profile } from "@/lib/data/types";
import { NutritionModeChoice } from "@/components/nutrition-mode";
import { NewsletterCard } from "@/components/newsletter-card";
import type { NewsletterStatus } from "@/lib/newsletter/server";

const STEPS = 5;
const POINT_ICONS = [ScanBarcode, Camera, BarChart3];

export function Onboarding({
  weeklyEnabled,
  vapidKey,
  hasGoal: initialHasGoal,
  profile,
  weightKg,
  news,
}: {
  weeklyEnabled: boolean;
  vapidKey: string;
  hasGoal: boolean;
  profile: Profile | null;
  weightKg: number | null;
  news: NewsletterStatus;
}) {
  const { t } = useI18n();
  const o = t.onboarding;
  const [step, setStep] = useState(0);
  const [hasGoal, setHasGoal] = useState(initialHasGoal);
  const [pending, start] = useTransition();
  const finish = () => start(() => finishOnboarding("/"));

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="mb-6 flex h-10 items-center justify-between">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="-ml-2 flex items-center gap-1 rounded-xl px-2 py-2 text-sm text-muted" aria-label={o.back}>
            <ChevronLeft className="size-4" /> {o.back}
          </button>
        ) : (
          <span />
        )}
        <button type="button" disabled={pending} onClick={() => finish()} className="rounded-xl px-2 py-2 text-sm text-muted">
          {o.skip}
        </button>
      </div>

      <div className="mb-6 flex gap-1.5" aria-label={fmt(o.step, { n: step + 1, total: STEPS })}>
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} className={cx("h-1 flex-1 rounded-full transition", i <= step ? "bg-accent" : "bg-surface-3")} />
        ))}
      </div>

      <div className="flex-1 space-y-5">
        {step === 0 && (
          <>
            <div>
              <h1 className="text-[28px] font-semibold tracking-tight">{o.welcomeTitle}</h1>
              <p className="mt-1 text-muted">{o.welcomeText}</p>
            </div>
            <ul className="space-y-3">
              {o.points.map((p, i) => {
                const Icon = POINT_ICONS[i] ?? Sparkles;
                return (
                  <li key={p} className="flex gap-3 rounded-3xl border border-line bg-surface p-4">
                    <Icon className="mt-0.5 size-5 shrink-0 text-accent" />
                    <span className="text-[15px] leading-snug">{p}</span>
                  </li>
                );
              })}
            </ul>
            <div>
              <h2 className="mb-2 text-base font-semibold">{t.sportMode.choiceTitle}</h2>
              <NutritionModeChoice initial={profile?.nutrition_tracking ?? true} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-tight">{o.aboutTitle}</h1>
              <p className="mt-1 text-muted">{o.aboutText}</p>
            </div>
            <Card>
              <AboutYou
                profile={profile}
                weightKg={weightKg}
                onDone={() => {
                  setHasGoal(true);
                  setStep(2);
                }}
              />
            </Card>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h1 className="flex items-center gap-2 text-[26px] font-semibold tracking-tight">
                <Sparkles className="size-6 text-[#d97757]" /> {o.connectTitle}
              </h1>
              <p className="mt-1 text-muted">{o.connectText}</p>
            </div>
            <Card>
              <QuickConnect />
            </Card>
            <a href="https://claude.ai/signup" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 text-sm text-muted underline-offset-2 hover:underline">
              <ExternalLink className="size-3.5" /> {o.noAccount}
            </a>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-tight">{o.examplesTitle}</h1>
              <p className="mt-1 text-muted">{o.examplesText}</p>
            </div>
            <div className="space-y-2">
              {o.examples.map((ex) => (
                <a key={ex.label} href={claudeLink(ex.prompt)} target="_blank" rel="noreferrer" className="block rounded-3xl border border-line bg-surface p-4 transition hover:bg-surface-2 active:scale-[0.99]">
                  <span className="flex items-center gap-2 font-medium">
                    <Sparkles className="size-4 text-[#d97757]" /> {ex.label}
                  </span>
                  <span className="mt-1 block text-sm text-muted">„{ex.prompt}“</span>
                </a>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div>
              <h1 className="text-[26px] font-semibold tracking-tight">{o.weeklyTitle}</h1>
              <p className="mt-1 text-muted">{o.weeklyText}</p>
            </div>
            <Card>
              <WeeklySummaryToggle enabled={weeklyEnabled} vapidKey={vapidKey} />
            </Card>
            {news !== "unavailable" && (
              <Card>
                <NewsletterCard initial={news} />
              </Card>
            )}
            {!hasGoal && <p className="text-sm text-muted">{o.goalHint}</p>}
          </>
        )}
      </div>

      <div className="mt-8 space-y-2">
        {step === 1 ? (
          // the form has its own save button; voice setup through Claude is the alternative
          <Button type="button" variant="ghost" className="w-full" onClick={() => setStep(2)}>
            {hasGoal ? o.next : o.aboutLater}
          </Button>
        ) : step < STEPS - 1 ? (
          <>
            <Button type="button" className="w-full" onClick={() => setStep(step + 1)}>
              {o.next}
            </Button>
            {step === 2 && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => setStep(step + 1)}>
                {o.later}
              </Button>
            )}
          </>
        ) : (
          <Button type="button" className="w-full" disabled={pending} onClick={() => finish()}>
            {o.finish}
          </Button>
        )}
      </div>
    </main>
  );
}
