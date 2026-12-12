"use client";
import { useState, useTransition } from "react";
import { CalendarArrowUp, Check, CircleCheck, Pencil, Play, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { addDays, formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { paceLabel } from "@/lib/training/pace";
import { INTENSITIES, PLANNED_ACTIVITIES, type Intensity, type PlannedActivity, type PlannedSession } from "@/lib/sport";
import { Button, Input, Notice, Select, cx } from "@/components/ui";
import {
  completePlannedStrengthAction,
  deletePlannedSessionAction,
  logPlannedSessionAction,
  movePlannedSessionAction,
  startPlannedStrengthAction,
  updatePlannedSessionAction,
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
  const [editing, setEditing] = useState(false);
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
          aria-label={t.plan.editOne}
          disabled={pending}
          onClick={() => {
            setLogging(false);
            setEditing((v) => !v);
          }}
          className={cx("grid size-9 shrink-0 place-items-center rounded-xl text-faint transition hover:bg-surface-3 hover:text-text", editing && "bg-surface-3 text-text")}
        >
          <Pencil className="size-4" />
        </button>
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
      {item.status !== "done" && s.activity !== "rest" && !logging && !editing && (canLog || canDoStrength || item.status === "missed" || s.session_date === today) && (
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
      {editing && <EditForm session={s} onDone={() => setEditing(false)} />}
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

/** Inline form to change a planned session (day, type, title, minutes, km, intensity, details). */
function EditForm({ session: s, onDone }: { session: PlannedSession; onDone: () => void }) {
  const { t, locale } = useI18n();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const [date, setDate] = useState(s.session_date);
  const [activity, setActivity] = useState<PlannedActivity>(s.activity);
  const [title, setTitle] = useState(s.title);
  const [minutes, setMinutes] = useState(s.duration_min !== null ? String(s.duration_min) : "");
  const [km, setKm] = useState(s.distance_km !== null ? String(s.distance_km).replace(".", locale.startsWith("de") ? "," : ".") : "");
  const [intensity, setIntensity] = useState<Intensity | "">(s.intensity ?? "");
  const [details, setDetails] = useState(s.details ?? "");
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const label = "block min-w-0 text-xs text-muted";

  return (
    <form
      className="mt-3 space-y-2 border-t border-line pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(false);
        const mins = num(minutes);
        start(async () => {
          const res = await updatePlannedSessionAction(s.id, {
            date,
            activity,
            title,
            details: details.trim() || null,
            duration_min: mins === null ? null : Math.round(mins),
            distance_km: num(km),
            intensity: intensity || null,
          });
          if (res.ok) onDone();
          else setError(true);
        });
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          {t.plan.fDate}
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="mt-1" />
        </label>
        <label className={label}>
          {t.plan.fActivity}
          <Select value={activity} onChange={(e) => setActivity(e.target.value as PlannedActivity)} className="mt-1">
            {PLANNED_ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {t.plan.activities[a]}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <label className={label}>
        {t.plan.fTitle}
        <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} required className="mt-1" />
      </label>
      <div className="grid grid-cols-[1fr_1fr_1.5fr] gap-2">
        <label className={label}>
          {t.plan.minutes}
          <Input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} className="mt-1" />
        </label>
        <label className={label}>
          {t.plan.km}
          <Input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} className="mt-1" />
        </label>
        <label className={label}>
          {t.plan.fIntensity}
          <Select value={intensity} onChange={(e) => setIntensity(e.target.value as Intensity | "")} className="mt-1 px-3 pr-3">
            <option value="">{t.plan.fNoIntensity}</option>
            {INTENSITIES.map((i) => (
              <option key={i} value={i}>
                {t.plan.intensities[i]}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <label className={label}>
        {t.plan.fDetails}
        <textarea
          value={details}
          maxLength={1000}
          rows={3}
          onChange={(e) => setDetails(e.target.value)}
          className="mt-1 w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[16px] leading-snug text-text outline-none transition placeholder:text-faint focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
        />
      </label>
      {error && <Notice tone="error">{t.plan.editError}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {t.common.save}
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={onDone}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
