import Link from "next/link";
import { ArrowRightLeft, Check, Circle, ClipboardCheck, Plus, Sparkles, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { formatNumber } from "@/lib/format";
import { addDays, formatDate, startOfWeek } from "@/lib/dates";
import type { PlanReview, ReviewStatus } from "@/lib/training/plan-review";
import type { PlannedSession } from "@/lib/sport";
import { Card, ProgressBar, SectionTitle, buttonClass, cx } from "@/components/ui";

const STATUS_ICON: Record<ReviewStatus, { icon: typeof Check; cls: string }> = {
  done: { icon: Check, cls: "bg-fiber/15 text-fiber" },
  moved: { icon: ArrowRightLeft, cls: "bg-accent/15 text-accent" },
  missed: { icon: X, cls: "bg-warn/15 text-warn" },
  open: { icon: Circle, cls: "bg-surface-3 text-faint" },
};

type Review = PlanReview & { nextWeek: PlannedSession[] };

/**
 * Which Claude question fits: a finished week (or its Sunday) asks to adjust next
 * week, the running week asks to adjust its rest. Weeks further back get none.
 */
export function adjustAction(r: Review, today: string, t: Dictionary): { label: string; prompt: string } | null {
  const thisMonday = startOfWeek(today);
  if (r.from < addDays(thisMonday, -7) || r.from > thisMonday) return null;
  if (r.to <= today) {
    const nextFrom = addDays(r.to, 1);
    return { label: t.planReview.adjustNext, prompt: fmt(t.planReview.nextPrompt, { from: r.from, to: r.to, nextFrom, nextTo: addDays(nextFrom, 6) }) };
  }
  return { label: t.planReview.adjustRest, prompt: fmt(t.planReview.restPrompt, { from: r.from, to: r.to, nextFrom: addDays(today, 1) }) };
}

function summaryParts(r: Review, t: Dictionary): string[] {
  const { totals: s } = r;
  const parts: string[] = [];
  if (s.moved) parts.push(fmt(t.planReview.moved, { n: s.moved }));
  if (s.missed) parts.push(fmt(t.planReview.missed, { n: s.missed }));
  if (s.open) parts.push(fmt(t.planReview.open, { n: s.open }));
  if (s.extra) parts.push(fmt(t.planReview.extra, { n: s.extra }));
  return parts;
}

const activityName = (a: string, t: Dictionary) => (t.plan.activities as Record<string, string>)[a] ?? (t.training.activities as Record<string, string>)[a] ?? a;

function amount(minutes: number | null, km: number | null, locale: string): string {
  return [minutes ? `${formatNumber(minutes, locale)} min` : null, km ? `${formatNumber(km, locale, 1)} km` : null].filter(Boolean).join(" · ");
}

/**
 * Plan vs. done for one week. `compact` is the Sunday/Monday card on the start
 * page (numbers + Claude button), the full card on the week page lists each item.
 */
export function PlanReviewCard({ review: r, today, t, locale, compact = false }: { review: Review; today: string; t: Dictionary; locale: string; compact?: boolean }) {
  const s = r.totals;
  const due = s.done + s.moved + s.missed;
  const action = adjustAction(r, today, t);
  const nextReal = r.nextWeek.filter((x) => x.activity !== "rest").length;
  const day = (d: string) => formatDate(d, locale, { weekday: "short" });
  const parts = summaryParts(r, t);

  return (
    <Card>
      <SectionTitle
        action={
          compact ? (
            <Link href={`/week?start=${r.from}`} className="text-xs text-muted hover:text-text">
              {t.planReview.details}
            </Link>
          ) : undefined
        }
      >
        <span className="inline-flex items-center gap-2">
          <ClipboardCheck className="size-4 text-accent" /> {compact ? t.planReview.sundayTitle : t.planReview.title}
        </span>
      </SectionTitle>

      {s.planned > 0 && (
        <div className="mb-3">
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{due ? fmt(t.planReview.summary, { done: s.done + s.moved, due }) : fmt(t.planReview.summaryNoneDue, { planned: s.planned })}</span>
            {s.adherence !== null && (
              <span className={cx("num text-sm font-semibold", s.adherence >= 80 ? "text-fiber" : s.adherence >= 50 ? "text-warn" : "text-danger")}>{s.adherence} %</span>
            )}
          </div>
          <ProgressBar value={s.done + s.moved} max={due || s.planned} color={s.adherence !== null && s.adherence < 50 ? "var(--warn)" : undefined} />
          {(parts.length > 0 || s.plannedKm > 0) && (
            <p className="num mt-1.5 text-xs text-muted">
              {[...parts, ...(s.plannedKm > 0 ? [fmt(t.planReview.km, { actual: formatNumber(s.actualKm, locale, 1), planned: formatNumber(s.plannedKm, locale, 1) })] : [])].join(
                " · ",
              )}
            </p>
          )}
        </div>
      )}

      {!compact && s.planned > 0 && (
        <ul className="mb-3 divide-y divide-line">
          {r.items.map((i) => {
            const st = STATUS_ICON[i.status];
            const Icon = st.icon;
            const planned = amount(i.planned.minutes, i.planned.km, locale);
            const actual = i.actual ? amount(i.actual.minutes, i.actual.km, locale) : "";
            return (
              <li key={`${i.date}-${i.id}`} className="flex items-start gap-3 py-2.5">
                <span className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", st.cls)}>
                  <Icon className="size-3.5" strokeWidth={2.4} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">{i.name}</span>
                    <span className="shrink-0 text-xs text-muted">{day(i.date)}</span>
                  </div>
                  <div className="num text-xs text-muted">
                    {[activityName(i.activity, t), i.intensity ? (t.plan.intensities as Record<string, string>)[i.intensity] : null, planned].filter(Boolean).join(" · ")}
                  </div>
                  <div className={cx("num text-xs", i.status === "missed" ? "text-warn" : i.status === "open" ? "text-faint" : "text-fiber")}>
                    {i.status === "moved" && i.doneOn ? fmt(t.planReview.status.moved, { day: day(i.doneOn) }) : t.planReview.status[i.status]}
                    {actual && ` · ${actual}`}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!compact && r.extras.length > 0 && (
        <div className="mb-3">
          <div className="mb-1 text-xs font-medium text-muted">{t.planReview.extrasTitle}</div>
          <ul className="space-y-1">
            {r.extras.map((e) => (
              <li key={e.id} className="flex items-center gap-2 text-sm">
                <Plus className="size-3.5 text-accent" />
                <span className="min-w-0 flex-1 truncate">{e.name || activityName(e.activity, t)}</span>
                <span className="num shrink-0 text-xs text-muted">{[day(e.date), amount(e.minutes, e.km, locale)].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {action && s.planned > 0 && (
        <>
          {r.to <= today && <p className="mb-2 text-xs text-muted">{nextReal ? fmt(t.planReview.nextPlanned, { n: nextReal }) : t.planReview.nothingNext}</p>}
          <a href={claudeLink(action.prompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "w-full")}>
            <Sparkles className="size-4 text-accent" /> {action.label}
          </a>
          {!compact && <p className="mt-2 text-xs text-faint">{t.planReview.hint}</p>}
        </>
      )}
    </Card>
  );
}
