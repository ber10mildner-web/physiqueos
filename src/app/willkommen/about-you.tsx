"use client";
import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button, Field, Input, Notice, Select, cx } from "@/components/ui";
import { GOAL_TYPES, TRAINING_LEVELS, type GoalType, type TrainingLevel } from "@/lib/body/goals";
import type { Profile } from "@/lib/data/types";
import { saveAboutYou } from "./actions";

type Sex = "male" | "female";
type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";

function Segments<T extends string>({ options, value, onChange, label, cols }: { options: { value: T; label: string; hint?: string }[]; value: T | null; onChange: (v: T) => void; label: (v: T) => string; cols: number }) {
  return (
    <div className={cx("grid gap-1 rounded-2xl bg-surface-2 p-1", cols === 2 ? "grid-cols-2" : "grid-cols-3")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx("min-h-10 rounded-xl px-1.5 py-1.5 text-[13px] leading-tight font-medium transition", value === o.value ? "bg-surface-3 text-text shadow" : "text-muted")}
        >
          {label(o.value)}
          {o.hint && <span className="block text-[10px] font-normal text-faint">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Everything Visely needs for calories and macros on one screen of the first-start guide:
 * body data, today's weight and the goal. Saving creates the targets right away.
 */
export function AboutYou({ profile, weightKg, onDone }: { profile: Profile | null; weightKg: number | null; onDone: () => void }) {
  const { t } = useI18n();
  const o = t.onboarding;
  const [sex, setSex] = useState<Sex | null>(profile?.sex ?? null);
  const [birth, setBirth] = useState(profile?.birth_date ?? "");
  const [height, setHeight] = useState(profile?.height_cm ? String(profile.height_cm) : "");
  const [weight, setWeight] = useState(weightKg ? String(weightKg) : "");
  const [activity, setActivity] = useState<Activity | "">((profile?.activity_level as Activity | null) ?? "");
  const [goal, setGoal] = useState<GoalType | null>(null);
  const [level, setLevel] = useState<TrainingLevel | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const num = (v: string) => Number(v.replace(",", "."));
  const complete = sex && birth && num(height) >= 100 && num(weight) >= 30 && activity && goal && level;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!complete) return setError(true);
        setError(false);
        start(async () => {
          const res = await saveAboutYou({ sex, birth_date: birth, height_cm: num(height), weight_kg: num(weight), activity_level: activity, goal_type: goal, training_level: level });
          if (res.ok) onDone();
          else setError(true);
        });
      }}
    >
      <Field label={t.settings.sex}>
        <Segments<Sex> cols={2} options={[{ value: "female", label: "" }, { value: "male", label: "" }]} value={sex} onChange={setSex} label={(v) => t.settings.sexes[v]} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.settings.height}>
          <Input type="number" inputMode="decimal" min={100} max={250} value={height} onChange={(e) => setHeight(e.target.value)} placeholder="170" />
        </Field>
        <Field label={o.weightToday}>
          <Input type="number" inputMode="decimal" step="0.1" min={30} max={300} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" />
        </Field>
      </div>
      <Field label={t.settings.birthDate}>
        <Input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} />
      </Field>
      <Field label={t.settings.activity}>
        <Select value={activity} onChange={(e) => setActivity(e.target.value as Activity)}>
          <option value="">–</option>
          {(Object.keys(t.settings.activities) as Activity[]).map((k) => (
            <option key={k} value={k}>
              {t.settings.activities[k]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.bodyGoal.goal}>
        <Segments<GoalType> cols={2} options={GOAL_TYPES.map((g) => ({ value: g, label: "" }))} value={goal} onChange={setGoal} label={(v) => t.bodyGoal.types[v]} />
        {goal && <p className="mt-1.5 text-xs text-muted">{t.bodyGoal.typeHints[goal]}</p>}
      </Field>
      <Field label={t.bodyGoal.level}>
        <Segments<TrainingLevel>
          cols={3}
          options={TRAINING_LEVELS.map((l) => ({ value: l, label: "", hint: t.bodyGoal.levelHints[l] }))}
          value={level}
          onChange={setLevel}
          label={(v) => t.bodyGoal.levels[v]}
        />
      </Field>
      {error && <Notice tone="error">{complete ? t.common.error : o.aboutMissing}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t.common.saving : o.aboutSave}
      </Button>
    </form>
  );
}
