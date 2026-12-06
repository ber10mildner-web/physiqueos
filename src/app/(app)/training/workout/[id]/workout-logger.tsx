"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, LineChart, Plus, TrendingUp, Trophy, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import type { Exercise, ExerciseNote, Workout, WorkoutSet } from "@/lib/data/types";
import { coachNext, estimate1RM, repRecords, strengthHistory, volume } from "@/lib/training/calc";
import type { ExerciseHint } from "@/lib/training/hints";
import { Button, Card, Notice, cx } from "@/components/ui";
import { ExercisePicker, exerciseName } from "../../exercise-picker";
import { addSetAction, deleteSetAction, deleteWorkoutAction, finishWorkoutAction, hintAction, rateTrainingAction } from "../../actions";
import { RatingFields, RatingSummary, emptyRating, isRated } from "@/components/rating-form";
import type { TrainingRating } from "@/lib/data/types";
import { StrengthChart } from "@/components/strength-chart";
import { ExerciseFeeling } from "./exercise-feeling";
import { WorkoutTimes } from "./workout-times";

type Target = { target_sets: number; rep_min: number; rep_max: number };

export function WorkoutLogger({
  workout,
  exercises: initialExercises,
  targets,
  order,
  hints: initialHints,
  timeZone,
}: {
  workout: Workout;
  exercises: Exercise[];
  targets: Record<string, Target>;
  order: string[];
  hints: Record<string, ExerciseHint>;
  timeZone: string;
}) {
  const { t, locale } = useI18n();
  const [exercises, setExercises] = useState(initialExercises);
  const [extra, setExtra] = useState<string[]>([]);
  const [hints, setHints] = useState(initialHints);
  const [picking, setPicking] = useState(false);
  const [pending, start] = useTransition();
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const ids = [...new Set([...order, ...extra])];
  const working = workout.sets.filter((s) => !s.is_warmup);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface px-3 py-2.5">
          <div className="text-xs text-muted">{t.training.sets}</div>
          <div className="num text-lg font-semibold">{working.length}</div>
        </div>
        <div className="rounded-2xl bg-surface px-3 py-2.5">
          <div className="text-xs text-muted">{t.training.volume}</div>
          <div className="num text-lg font-semibold">{formatNumber(volume(workout.sets), locale)} kg</div>
        </div>
      </div>

      {ids.map((exId) => {
        const ex = byId.get(exId);
        if (!ex) return null;
        return (
          <ExerciseBlock
            key={exId}
            workoutId={workout.id}
            workoutDate={workout.workout_date}
            exercise={ex}
            sets={workout.sets.filter((s) => s.exercise_id === exId)}
            target={targets[exId]}
            hint={hints[exId]}
            note={workout.exercise_notes.find((n) => n.exercise_id === exId)}
            finished={Boolean(workout.finished_at)}
          />
        );
      })}

      <Button type="button" variant="secondary" className="w-full" onClick={() => setPicking(true)}>
        <Plus className="size-4" /> {t.training.addExercise}
      </Button>

      <WorkoutTimes id={workout.id} date={workout.workout_date} startedAt={workout.started_at} finishedAt={workout.finished_at} timeZone={timeZone} />

      <WorkoutRating workout={workout} />
      <Button
        type="button"
        variant="danger"
        className="w-full"
        disabled={pending}
        onClick={() => confirm(t.common.confirmDelete) && start(async () => void (await deleteWorkoutAction(workout.id)))}
      >
        {t.training.deleteWorkout}
      </Button>

      {picking && (
        <ExercisePicker
          exercises={exercises}
          onClose={() => setPicking(false)}
          onPick={async (e) => {
            setPicking(false);
            if (!byId.has(e.id)) setExercises((xs) => [...xs, e]);
            setExtra((x) => [...x, e.id]);
            if (!hints[e.id]) {
              const h = await hintAction(e.id, workout.id);
              setHints((hs) => ({ ...hs, [e.id]: h }));
            }
          }}
        />
      )}
    </div>
  );
}

export function ExerciseBlock({
  workoutId,
  workoutDate,
  exercise,
  sets,
  target,
  hint,
  note,
  finished = false,
}: {
  workoutId: string;
  workoutDate: string;
  exercise: Exercise;
  sets: WorkoutSet[];
  target?: Target;
  hint?: ExerciseHint;
  note?: ExerciseNote;
  finished?: boolean;
}) {
  const { t, locale } = useI18n();
  const workingSets = sets.filter((s) => !s.is_warmup);
  // Exercises that are already done start folded to one line, so the open ones stay in reach.
  // Only decided on first render: finishing the last set while logging does not snap the card shut.
  const [open, setOpen] = useState(() => (finished ? workingSets.length === 0 : !(target && workingSets.length >= target.target_sets)));
  const repMin = target?.rep_min ?? 8;
  const repMax = target?.rep_max ?? 12;
  const suggestion = hint ? coachNext(hint.sessions ?? [hint.lastSets], repMin, repMax, exercise.equipment) : null;
  const lastLogged = sets.filter((s) => !s.is_warmup).at(-1);
  const [kg, setKg] = useState(lastLogged ? String(lastLogged.weight_kg) : suggestion && suggestion.kind !== "first" ? String(suggestion.weight_kg) : "");
  const [reps, setReps] = useState(lastLogged ? String(lastLogged.reps) : suggestion && suggestion.kind !== "first" ? String(suggestion.reps) : "");
  const [warmup, setWarmup] = useState(false);
  const [pr, setPr] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const [showStats, setShowStats] = useState(false);

  const w = Number(kg.replace(",", "."));
  const r = Number(reps);
  const valid = kg.trim() !== "" && Number.isFinite(w) && w >= 0 && w <= 1000 && Number.isInteger(r) && r > 0 && r <= 200;

  const add = () => {
    setError(false);
    start(async () => {
      const res = await addSetAction({ workoutId, exerciseId: exercise.id, reps: r, weight_kg: w, is_warmup: warmup });
      if (!res.ok) return setError(true);
      const best = hint?.records.best1RM?.value;
      const e = estimate1RM(w, r);
      setPr(!warmup && best !== undefined && e !== null && e > best + 1e-9);
      setWarmup(false);
    });
  };

  const done = sets.filter((s) => !s.is_warmup).length;
  // Sets with more reps than ever before at their weight (also when they are not today's strongest set).
  const weightRecords = hint?.bestReps ? repRecords(sets, hint.bestReps) : [];
  // Today's best set so far, appended to the chart while logging.
  const todayPoint = (metric: "e1rm" | "reps") => {
    const h = strengthHistory(sets.map((s) => ({ ...s, workout_id: workoutId, workout_date: workoutDate })));
    return h.metric === metric ? (h.points[0] ?? null) : null;
  };
  const kgText = (v: number) => formatNumber(v, locale, 1);
  const suggestionText = !suggestion
    ? null
    : suggestion.kind === "first"
      ? fmt(t.training.suggestFirst, { min: repMin, max: repMax })
      : suggestion.kind === "increase"
        ? fmt(t.training.coachIncrease, { weight: kgText(suggestion.weight_kg), reps: suggestion.reps, from: kgText(suggestion.from_kg), max: repMax })
        : suggestion.kind === "lighter"
          ? fmt(t.training.coachLighter, { weight: kgText(suggestion.weight_kg), reps: suggestion.reps, min: repMin, max: repMax })
          : suggestion.kind === "deload"
            ? fmt(t.training.coachDeload, { weight: kgText(suggestion.weight_kg), reps: suggestion.reps, n: suggestion.sessions })
            : exercise.equipment === "bodyweight"
              ? fmt(t.training.coachRepsBodyweight, { reps: suggestion.reps })
              : fmt(t.training.coachReps, { weight: kgText(suggestion.weight_kg), reps: suggestion.reps });
  const canApply = suggestion && suggestion.kind !== "first" && !(kg === String(suggestion.weight_kg) && reps === String(suggestion.reps));

  return (
    <Card>
      <div className={cx("flex items-start gap-2", open && "mb-2")}>
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-w-0 flex-1 items-start gap-1.5 text-left">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">{exerciseName(exercise, locale)}</h3>
            <div className="text-xs text-muted">
              {target ? `${done}/${target.target_sets} ${t.training.sets} · ${repMin}–${repMax} ${t.training.reps}` : `${done} ${t.training.sets}`}
            </div>
            {!open && workingSets.length > 0 && (
              <div className="num mt-0.5 truncate text-xs text-text">
                {workingSets.map((x) => `${formatNumber(x.weight_kg, locale, 1)}×${x.reps}`).join(", ")}
              </div>
            )}
          </div>
          <ChevronDown className={cx("mt-1 size-4 shrink-0 text-faint transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t.training.progress}
          aria-expanded={showStats}
          onClick={() => {
            setOpen(true);
            setShowStats((v) => !open || !v);
          }}
          className={cx("grid size-9 place-items-center rounded-xl", showStats ? "bg-accent/15 text-accent" : "text-muted hover:bg-surface-2")}
        >
          <LineChart className="size-4" />
        </button>
      </div>

      {open && (
        <>
      {/* statistics only on request, so the workout stays tidy */}
      {showStats && (
        <div className="mb-2 rounded-xl bg-surface-2/50 px-2 pb-2 pt-1">
          {hint?.history && hint.history.points.length + (todayPoint(hint.history.metric) ? 1 : 0) >= 2 ? (
            <StrengthChart compact history={hint.history} today={todayPoint(hint.history.metric)} />
          ) : (
            <p className="px-1 pt-1 text-xs text-muted">{t.training.statsTooFew}</p>
          )}
          <Link href={`/training/exercise/${exercise.id}`} className="mt-1 flex items-center justify-end gap-1 px-1 text-xs font-medium text-accent">
            {t.training.statsDetails}
            <ChevronRight className="size-3.5" />
          </Link>
        </div>
      )}
      {hint && hint.lastSets.length > 0 && (
        <p className="num mt-1 text-xs text-muted">
          {fmt(t.training.lastTime, {
            sets: hint.lastSets
              .filter((s) => !s.is_warmup)
              .map((s) => `${formatNumber(s.weight_kg, locale, 1)}×${s.reps}`)
              .join(", "),
          })}
        </p>
      )}
      {suggestionText && (
        <div className="mt-1.5 flex items-start gap-2 rounded-xl bg-accent/10 px-3 py-2">
          <TrendingUp className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
          <p className="flex-1 text-xs leading-snug text-text">{suggestionText}</p>
          {canApply && (
            <button
              type="button"
              className="shrink-0 rounded-lg bg-accent/15 px-2 py-1 text-[11px] font-medium text-accent"
              onClick={() => {
                setKg(String(suggestion.weight_kg));
                setReps(String(suggestion.reps));
              }}
            >
              {t.training.coachApply}
            </button>
          )}
        </div>
      )}

      {sets.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {sets.map((s, i) => (
            <li key={s.id} className={cx("flex items-center gap-3 rounded-xl px-3 py-2", s.is_warmup ? "bg-surface-2/50 text-muted" : "bg-surface-2")}>
              <span className="w-5 text-xs text-faint">{s.is_warmup ? "W" : i + 1 - sets.slice(0, i).filter((x) => x.is_warmup).length}</span>
              <span className="num flex-1">
                {formatNumber(s.weight_kg, locale, 1)} kg × {s.reps}
              </span>
              <button
                type="button"
                aria-label={t.common.delete}
                className="text-faint hover:text-danger"
                onClick={() =>
                  start(async () => {
                    await deleteSetAction(s.id);
                  })
                }
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {weightRecords.length > 0 && (
        <ul className="mt-2 space-y-1">
          {weightRecords.map((w) => (
            <li key={w.weight_kg} className="num flex items-center gap-1.5 px-1 text-xs text-accent">
              <Trophy className="size-3.5 shrink-0" aria-hidden="true" />
              {fmt(t.training.repRecord, { set: `${formatNumber(w.weight_kg, locale, 1)} kg × ${w.reps}` })}
            </li>
          ))}
        </ul>
      )}

      {pr && (
        <div className="mt-3">
          <Notice tone="success">
            <span className="inline-flex items-center gap-2">
              <Trophy className="size-4" /> {t.training.newPr}
            </span>
          </Notice>
        </div>
      )}

      <div className="mt-3 flex items-end gap-2">
        <label className="flex-1">
          <span className="mb-1 block text-xs text-muted">{t.training.weight}</span>
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min={0}
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            className="num h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-[16px] outline-none focus:border-accent/60"
          />
        </label>
        <label className="flex-1">
          <span className="mb-1 block text-xs text-muted">{t.training.reps}</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            className="num h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-[16px] outline-none focus:border-accent/60"
          />
        </label>
        <button
          type="button"
          onClick={() => setWarmup((v) => !v)}
          className={cx("h-11 rounded-xl px-3 text-xs font-medium", warmup ? "bg-warn/15 text-warn" : "bg-surface-2 text-muted")}
          aria-pressed={warmup}
        >
          {t.training.warmup}
        </button>
        <button
          type="button"
          disabled={!valid || pending}
          onClick={add}
          aria-label={t.training.addSet}
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink disabled:opacity-40"
        >
          <Plus className="size-5" />
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-danger">{t.errors.invalidInput}</p>}
      <ExerciseFeeling workoutId={workoutId} exerciseId={exercise.id} initial={note} />
        </>
      )}
    </Card>
  );
}

function WorkoutRating({ workout }: { workout: Workout }) {
  const { t } = useI18n();
  const saved: TrainingRating = { feeling: workout.feeling, energy: workout.energy, effort: workout.effort, rating_note: workout.rating_note };
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<TrainingRating>(isRated(saved) ? saved : emptyRating);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  if (!workout.finished_at && !open) {
    return (
      <Button type="button" className="w-full" onClick={() => setOpen(true)}>
        {t.training.finish}
      </Button>
    );
  }

  if (workout.finished_at && !open) {
    return (
      <Card>
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-semibold">{t.rating.title}</h3>
          <button type="button" className="text-sm font-medium text-accent" onClick={() => setOpen(true)}>
            {isRated(saved) ? t.rating.edit : t.rating.rate}
          </button>
        </div>
        {isRated(saved) && <RatingSummary value={saved} />}
      </Card>
    );
  }

  const finishing = !workout.finished_at;
  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t.rating.title}</h3>
      <RatingFields value={value} onChange={setValue} />
      {error && <p className="mt-2 text-xs text-danger">{t.errors.invalidInput}</p>}
      <div className="mt-4 space-y-2">
        <Button
          type="button"
          className="w-full"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(false);
              if (finishing) {
                const res = await finishWorkoutAction(workout.id, isRated(value) ? value : null);
                if (res && !res.ok) setError(true);
                return;
              }
              const res = await rateTrainingAction("workout", workout.id, value);
              if (!res.ok) return setError(true);
              setOpen(false);
            })
          }
        >
          {pending ? t.common.saving : finishing ? t.rating.saveAndFinish : t.common.save}
        </Button>
        {finishing ? (
          <Button type="button" variant="ghost" className="w-full" disabled={pending} onClick={() => start(async () => void (await finishWorkoutAction(workout.id, null)))}>
            {t.rating.finishWithout}
          </Button>
        ) : (
          <Button type="button" variant="ghost" className="w-full" disabled={pending} onClick={() => setOpen(false)}>
            {t.common.cancel}
          </Button>
        )}
      </div>
    </Card>
  );
}
