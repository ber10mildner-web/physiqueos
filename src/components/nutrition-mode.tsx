"use client";
import { useState, useTransition } from "react";
import { Apple, Dumbbell } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { setNutritionTracking } from "@/app/(app)/settings/actions";
import { Notice, cx } from "./ui";

/**
 * "What do you want to track?": training + nutrition, or only sport (sport mode).
 * Saves on tap. Used in the first-start guide and under Settings > Extras.
 */
export function NutritionModeChoice({ initial }: { initial: boolean }) {
  const { t } = useI18n();
  const m = t.sportMode;
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pick = (value: boolean) => {
    if (value === on || pending) return;
    const before = on;
    setOn(value);
    setError(null);
    start(async () => {
      const res = await setNutritionTracking(value);
      if (!res.ok) {
        setOn(before);
        setError(res.error === "migration" ? m.migration : t.errors.invalidInput);
      }
    });
  };
  const options = [
    { value: true, icon: Apple, title: m.full, hint: m.fullHint },
    { value: false, icon: Dumbbell, title: m.sport, hint: m.sportHint },
  ];
  return (
    <div className="space-y-2" role="radiogroup" aria-label={m.choiceTitle}>
      {options.map(({ value, icon: Icon, title, hint }) => (
        <button
          key={String(value)}
          type="button"
          role="radio"
          aria-checked={on === value}
          onClick={() => pick(value)}
          className={cx(
            "flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition active:scale-[0.99]",
            on === value ? "border-accent bg-accent/10" : "border-line bg-surface-2",
          )}
        >
          <Icon className={cx("mt-0.5 size-5 shrink-0", on === value ? "text-accent" : "text-muted")} />
          <span>
            <span className="block text-sm font-medium">{title}</span>
            <span className="block text-xs text-muted">{hint}</span>
          </span>
        </button>
      ))}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
