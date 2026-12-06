import Link from "next/link";
import { CalendarClock, HeartPulse, Lightbulb, Sparkles, TrendingUp } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { formatNumber } from "@/lib/format";
import type { SportDay } from "@/lib/sport-data";
import type { Signal } from "@/lib/sport/recovery";
import { tipText } from "@/lib/sport/tip-text";
import { Card, SectionTitle, buttonClass, cx } from "@/components/ui";

const LIGHT = { green: "bg-fiber", yellow: "bg-warn", red: "bg-danger" } as const;
const STATUS = { good: "text-fiber", watch: "text-warn", bad: "text-danger" } as const;

function goalLine(day: SportDay, t: Dictionary): string | null {
  const d = day.daysToGoal;
  const w = day.weeksToGoal;
  if (d === null || w === null) return null;
  return d < 0 ? t.sport.goalPast : d === 0 ? t.sport.goalToday : w === 1 ? t.sport.weekLeft : fmt(t.sport.weeksLeft, { n: w });
}

/** The sport goal with countdown and this week's plan progress. */
export function GoalCountdownCard({ day, t }: { day: SportDay; t: Dictionary }) {
  const { sport, planWeek } = day;
  if (!sport.sport_goal) {
    if (!sport.sport_type) return null;
    return (
      <Link href="/settings/sport" className="block">
        <Card className="flex items-center gap-3 transition hover:bg-surface-2/60">
          <CalendarClock className="size-5 shrink-0 text-accent" />
          <span className="text-sm text-muted">{t.plan.setGoal}</span>
        </Card>
      </Link>
    );
  }
  const line = goalLine(day, t);
  return (
    <Card>
      <SectionTitle action={<Link href="/settings/sport" className="text-xs text-muted hover:text-text">{t.common.edit}</Link>}>
        <span className="inline-flex items-center gap-2">
          <CalendarClock className="size-4 text-accent" /> {t.plan.title}
        </span>
      </SectionTitle>
      <p className="font-medium leading-snug">{sport.sport_goal}</p>
      {line && <p className="num mt-1 text-sm text-accent">{line}</p>}
      {planWeek.planned > 0 ? (
        <div className="mt-3">
          <div className="h-2 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round((planWeek.done / (planWeek.due || planWeek.planned)) * 100)}%` }} />
          </div>
          <p className="num mt-1.5 text-xs text-muted">
            {planWeek.due > 0
              ? [fmt(t.plan.weekProgress, { done: planWeek.done, due: planWeek.due }), planWeek.open > 0 ? fmt(t.plan.weekOpen, { n: planWeek.open }) : null].filter(Boolean).join(" · ")
              : fmt(t.planReview.summaryNoneDue, { planned: planWeek.planned })}
          </p>
        </div>
      ) : day.upcoming.length === 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted">{t.plan.noPlan}</p>
          <a href={claudeLink(t.sport.planPrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "w-full gap-1.5")}>
            <Sparkles className="size-4" /> {t.plan.makePlan}
          </a>
        </div>
      ) : null}
    </Card>
  );
}

function signalValue(s: Signal, t: Dictionary, locale: string): string {
  if (s.key === "load") return fmt(t.recovery.loadValue, { v: formatNumber(s.value, locale, 1) });
  if (s.key === "streak") return `${s.value}`;
  if (s.key === "sleep") return s.value > 100 ? `${Math.floor(s.value / 60)}:${String(s.value % 60).padStart(2, "0")} h` : `${s.value}`;
  const unit = s.key === "resting_hr" ? " bpm" : s.key === "hrv" ? " ms" : "";
  const usual = s.baseline !== null ? ` (${fmt(t.recovery.usual, { v: formatNumber(s.baseline, locale) })})` : "";
  return `${formatNumber(s.value, locale)}${unit}${usual}`;
}

/** The recovery traffic light with its signals. */
export function RecoveryCard({ day, t, locale }: { day: SportDay; t: Dictionary; locale: string }) {
  const r = day.recovery;
  return (
    <Card>
      <SectionTitle>
        <span className="inline-flex items-center gap-2">
          <HeartPulse className="size-4 text-accent" /> {t.recovery.title}
        </span>
      </SectionTitle>
      {!r ? (
        <p className="text-sm text-muted">{t.recovery.none}</p>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <span className={cx("mt-1 size-3.5 shrink-0 rounded-full", LIGHT[r.level])} aria-label={t.recovery.short[r.level]} />
            <p className="font-medium leading-snug">{t.recovery.levels[r.level]}</p>
          </div>
          <ul className="mt-3 space-y-1.5">
            {r.signals.map((s) => (
              <li key={s.key} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-muted">{t.recovery.signals[s.key]}</span>
                <span className="num text-right">
                  {signalValue(s, t, locale)} <span className={cx("text-xs", STATUS[s.status])}>· {t.recovery.status[s.status]}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">{t.recovery.disclaimer}</p>
        </>
      )}
    </Card>
  );
}

/** Up to three rule-based tips for today; no card at all when there is nothing to say. */
export function TipsCard({ day, t }: { day: SportDay; t: Dictionary }) {
  if (day.tips.length === 0) return null;
  return (
    <Card>
      <SectionTitle>
        <span className="inline-flex items-center gap-2">
          <Lightbulb className="size-4 text-accent" /> {t.tips.title}
        </span>
      </SectionTitle>
      <ul className="space-y-2">
        {day.tips.map((tip) => (
          <li key={tip.key} className="rounded-2xl bg-surface-2 px-3.5 py-2.5 text-sm leading-snug">
            {tipText(tip, t)}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Endurance volume this week vs. last week. */
export function VolumeCard({ day, t, locale }: { day: SportDay; t: Dictionary; locale: string }) {
  const { thisWeek, lastWeek } = day.volume;
  return (
    <Card>
      <SectionTitle>
        <span className="inline-flex items-center gap-2">
          <TrendingUp className="size-4 text-accent" /> {t.plan.volumeTitle}
        </span>
      </SectionTitle>
      <p className="num text-lg font-semibold">{fmt(t.plan.volumeValue, { km: formatNumber(thisWeek.km, locale, 1), min: formatNumber(thisWeek.minutes, locale), n: thisWeek.sessions })}</p>
      {thisWeek.runPace && <p className="num text-xs text-muted">{fmt(t.plan.runPace, { pace: thisWeek.runPace })}</p>}
      <p className="num text-xs text-muted">{fmt(t.plan.volumeLast, { km: formatNumber(lastWeek.km, locale, 1), min: formatNumber(lastWeek.minutes, locale) })}</p>
    </Card>
  );
}
