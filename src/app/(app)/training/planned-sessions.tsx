"use client";
import { useState, useTransition } from "react";
import { CalendarArrowUp, Check, CircleCheck, Play, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { addDays, formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { paceLabel } from "@/lib/training/pace";
import type { PlannedSession } from "@/lib/sport";
import { Button, Input, cx } from "@/components/ui";
import {
  completePlannedStrengthAction,
  deletePlannedSessionAction,
  logPlannedSessionAction,
  movePlannedSessionAction,
  startPlannedStrengthAction,
} from "./actions";

export interface PlannedItem {
  session: PlannedSession;
  /** done: a matching cardio or workout was logged (doneOn: on another day); missed: in the past and not done. */
  status: "open" | "done" | "missed";
  doneOn?: string;
}

/** Cardio-like sessions are logged with their minutes/km; strength by starting a workout or with one tap ("Erledigt"). */
const loggable = (s: PlannedSession) => s.activity !== "strength" && s.activity !== "rest";

/**
 * The training plan's sessions (written by Claude through the connector): missed
 * ones of the last week first, then the next two weeks. Open sessions up to today
 * can be logged as done with the planned values, or moved by a day.
 */
export function PlannedSessions({ items, today, hasActive = false }: { items: PlannedItem[]; today: string; hasActive?: boolean }) {
  const { t } = useI18n();
  if (!items.length) return <p className="text-sm text-muted">{t.plan.upcomingEmpty}</p>;
  const missed = items.filter((i) => i.status === "missed");
  const rest = items.filter((i) => i.status !== "missed");
  return (
    <div className="space-y-3">
      {missed.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-warn">{t.plan.missedTitle}</p>
          <ul className="space-y-2">
            {missed.map((i) => (
              <Row key={i.session.id} item={i} today={today} hasActive={hasActive} />
            ))}
          </ul>
        </div>
      )}
      {rest.length > 0 && (
        <ul className="space-y-2">
          {rest.map((i) => (
            <Row key={i.session.id} item={i} today={today} hasActive={hasActive} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Row({ item, today, hasActive }: { item: PlannedItem; today: string; hasActive: boolean }) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  const [logging, setLogging] = useState(false);
  const s = item.session;
  const [minutes, setMinutes] = useState(s.duration_min !== null ? String(s.duration_min) : "");
  const [km, setKm] = useState(s.distance_km !== null ? String(s.distance_km).replace(".", locale.startsWith("de") ? "," : ".") : "");
  const pace = paceLabel(s.distance_km, s.duration_min);
  const sub = [
    formatDate(s.session_date, locale, { weekday: "short", day: "numeric", month: "short" }),
    s.distance_km !== null ? `${formatNumber(s.distance_km, locale, 1)} km` : null,
    s.duration_min !== null ? `${formatNumber(s.duration_min, locale)} min` : null,
    pace && s.activity === "run" ? `${pace} /km` : null,
    s.intensity ? t.plan.intensities[s.intensity] : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const canLog = item.status !== "done" && loggable(s) && s.session_date <= today;
  const canDoStrength = item.status !== "done" && s.activity === "strength" && s.session_date <= today;
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const run = (fn: () => Promise<unknown>) => start(async () => void (await fn()));

  return (
    <li className={cx("rounded-2xl bg-surface-2 px-4 py-2.5", s.activity === "rest" && "opacity-70", item.status === "done" && "opacity-80")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-medium leading-snug">
            {s.title} <span className="text-xs font-normal text-faint">· {t.plan.activities[s.activity]}</span>
          </div>
          <div className="num text-xs text-muted">{sub}</div>
          {s.details && <p className="mt-1 text-xs leading-snug text-muted">{s.details}</p>}
          {item.status === "done" && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-fiber">
              <CircleCheck className="size-3.5" />
              {item.doneOn ? fmt(t.plan.doneOn, { day: formatDate(item.doneOn, locale, { weekday: "long" }) }) : t.schedule.done}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label={t.plan.deleteOne}
          disabled={pending}
          onClick={() => run(() => deletePlannedSessionAction(s.id))}
          className="grid size-9 shrink-0 place-items-center rounded-xl text-faint transition hover:bg-surface-3 hover:text-danger"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      {item.status !== "done" && s.activity !== "rest" && !logging && (canLog || canDoStrength || item.status === "missed" || s.session_date === today) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {canDoStrength && (
            <>
              <Button type="button" size="sm" disabled={pending || hasActive} onClick={() => run(() => startPlannedStrengthAction(s.id))} className="gap-1.5">
                <Play className="size-4" /> {t.plan.startWorkout}
              </Button>
              <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run(() => completePlannedStrengthAction(s.id))} className="gap-1.5">
                <Check className="size-4" /> {t.plan.markDone}
              </Button>
            </>
          )}
          {canLog && (
            <Button type="button" size="sm" onClick={() => setLogging(true)} disabled={pending} className="gap-1.5">
              <Check className="size-4" /> {t.plan.logDone}
            </Button>
          )}
          {item.status === "missed" && (
            <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run(() => movePlannedSessionAction(s.id, today))} className="gap-1.5">
              <CalendarArrowUp className="size-4" /> {t.plan.moveToday}
            </Button>
          )}
          {s.session_date === today && (
            <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run(() => movePlannedSessionAction(s.id, addDays(today, 1)))} className="gap-1.5">
              <CalendarArrowUp className="size-4" /> {t.plan.moveTomorrow}
            </Button>
          )}
        </div>
      )}
      {logging && (
        <form
          className="mt-2 flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const res = await logPlannedSessionAction(s.id, { duration_min: num(minutes), distance_km: num(km) });
              if (res.ok) setLogging(false);
            });
          }}
        >
          <label className="min-w-0 flex-1 text-xs text-muted">
            {t.plan.minutes}
            <Input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} required className="mt-1" />
          </label>
          <label className="min-w-0 flex-1 text-xs text-muted">
            {t.plan.km}
            <Input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} className="mt-1" />
          </label>
          <Button type="submit" size="sm" disabled={pending}>
            {t.common.save}
          </Button>
        </form>
      )}
    </li>
  );
}
