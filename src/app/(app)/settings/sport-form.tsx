"use client";
import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { SPORT_TYPES, daysUntil, weeksUntil, type SportType } from "@/lib/sport";
import type { SportProfile } from "@/lib/data/sport";
import { Button, Field, Input, Notice, buttonClass, cx } from "@/components/ui";
import { saveSportAction } from "./actions";

const textareaClass =
  "w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[16px] text-text outline-none placeholder:text-faint focus:border-accent/60";

/** The sport type, the exact goal in the user's words and extra details for Claude. */
export function SportForm({ sport, today }: { sport: SportProfile; today: string }) {
  const { t } = useI18n();
  const [type, setType] = useState<SportType | null>(sport.sport_type);
  const [goal, setGoal] = useState(sport.sport_goal ?? "");
  const [date, setDate] = useState(sport.sport_goal_date ?? "");
  const [note, setNote] = useState(sport.sport_note ?? "");
  const [saved, setSaved] = useState<SportProfile>(sport);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const touch = () => setStatus("idle");
  const chip = (on: boolean) => cx("rounded-xl px-2 text-[13px] font-medium transition", on ? "bg-surface-3 text-text shadow" : "text-muted");

  const days = daysUntil(today, saved.sport_goal_date);
  const weeks = weeksUntil(today, saved.sport_goal_date);
  const countdown =
    days === null || weeks === null ? null : days < 0 ? t.sport.goalPast : days === 0 ? t.sport.goalToday : weeks === 1 ? t.sport.weekLeft : fmt(t.sport.weeksLeft, { n: weeks });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{t.sport.intro}</p>

      <div>
        <div className="mb-1.5 text-[13px] text-muted">{t.sport.type}</div>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
          {SPORT_TYPES.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={type === x}
              onClick={() => {
                setType(x);
                touch();
              }}
              className={cx(chip(type === x), "min-h-11 py-1.5 leading-tight", x === "general" && "col-span-2")}
            >
              {t.sport.types[x]}
            </button>
          ))}
        </div>
        {type && <p className="mt-1.5 text-xs text-muted">{t.sport.typeHints[type]}</p>}
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">{t.sport.goal}</span>
        <textarea
          value={goal}
          onChange={(e) => {
            setGoal(e.target.value);
            touch();
          }}
          maxLength={300}
          rows={2}
          placeholder={t.sport.goalPlaceholder}
          className={textareaClass}
        />
      </label>

      <Field label={t.sport.goalDate} hint={t.sport.goalDateHint}>
        <Input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            touch();
          }}
        />
      </Field>

      <label className="block">
        <span className="mb-1.5 block text-[13px] text-muted">{t.sport.note}</span>
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            touch();
          }}
          maxLength={2000}
          rows={4}
          placeholder={t.sport.notePlaceholder}
          className={textareaClass}
        />
        <span className="mt-1 block text-xs text-faint">{t.sport.noteHint}</span>
      </label>

      {status === "error" && <Notice tone="error">{t.errors.invalidInput}</Notice>}
      <Button
        type="button"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const next: SportProfile = { sport_type: type, sport_goal: goal.trim() || null, sport_goal_date: date || null, sport_note: note.trim() || null };
            const res = await saveSportAction(next);
            setStatus(res.ok ? "saved" : "error");
            if (res.ok) setSaved(next);
          })
        }
      >
        {pending ? t.common.saving : status === "saved" ? `✓ ${t.common.saved}` : t.common.save}
      </Button>

      {countdown && <p className="num text-center text-sm font-medium">{countdown}</p>}

      <div className="space-y-2 rounded-2xl bg-surface-2 p-3">
        <div className="text-sm font-semibold">{t.sport.planTitle}</div>
        <p className="text-xs text-muted">{saved.sport_goal ? t.sport.planHint : t.sport.saveFirst}</p>
        {saved.sport_goal && (
          <a href={claudeLink(t.sport.planPrompt)} target="_blank" rel="noreferrer" className={cx(buttonClass("secondary", "sm"), "w-full gap-1.5")}>
            <Sparkles className="size-4" />
            {t.sport.planButton}
          </a>
        )}
      </div>
    </div>
  );
}
