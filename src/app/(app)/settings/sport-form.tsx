"use client";
import { useState, useTransition } from "react";
import { Plus, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import { MAX_CUSTOM_SPORTS, SPORT_TYPES, combinedSport, daysUntil, normalizeCustomSports, weeksUntil, type SportType } from "@/lib/sport";
import type { SportProfile } from "@/lib/data/sport";
import { Button, Field, Input, Notice, buttonClass, cx } from "@/components/ui";
import { saveSportAction } from "./actions";

const textareaClass =
  "w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[16px] text-text outline-none placeholder:text-faint focus:border-accent/60";

/** The sport types (several allowed), own sports, the exact goal in the user's words and extra details for Claude. */
export function SportForm({ sport, today }: { sport: SportProfile; today: string }) {
  const { t } = useI18n();
  const [types, setTypes] = useState<SportType[]>(sport.sport_types);
  const [custom, setCustom] = useState<string[]>(sport.custom_sports);
  const [newSport, setNewSport] = useState("");
  const [goal, setGoal] = useState(sport.sport_goal ?? "");
  const [date, setDate] = useState(sport.sport_goal_date ?? "");
  const [note, setNote] = useState(sport.sport_note ?? "");
  const [saved, setSaved] = useState<SportProfile>(sport);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const touch = () => setStatus("idle");
  const toggle = (x: SportType) => {
    setTypes((cur) => (cur.includes(x) ? cur.filter((y) => y !== x) : SPORT_TYPES.filter((y) => y === x || cur.includes(y))));
    touch();
  };
  const addCustom = () => {
    const next = normalizeCustomSports([...custom, newSport]);
    if (next.length === custom.length) return;
    setCustom(next);
    setNewSport("");
    touch();
  };
  const combined = combinedSport(types);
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
              aria-pressed={types.includes(x)}
              onClick={() => toggle(x)}
              className={cx(chip(types.includes(x)), "min-h-11 py-1.5 leading-tight", x === "general" && "col-span-2")}
            >
              {types.includes(x) && "✓ "}
              {t.sport.types[x]}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {types.length === 1 ? t.sport.typeHints[types[0]] : types.length > 1 && combined ? fmt(t.sport.combined, { type: t.sport.types[combined] }) : t.sport.typeMulti}
        </p>
      </div>

      <div>
        <div className="mb-1.5 text-[13px] text-muted">{t.sport.customTitle}</div>
        {custom.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {custom.map((name) => (
              <span key={name} className="inline-flex items-center gap-1 rounded-xl bg-surface-3 py-1 pr-1 pl-2.5 text-[13px] font-medium">
                {name}
                <button
                  type="button"
                  aria-label={fmt(t.sport.customRemove, { name })}
                  onClick={() => {
                    setCustom(custom.filter((c) => c !== name));
                    touch();
                  }}
                  className="grid size-6 place-items-center rounded-lg text-muted"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
        {custom.length < MAX_CUSTOM_SPORTS && (
          <div className="flex gap-2">
            <Input
              value={newSport}
              maxLength={40}
              placeholder={t.sport.customPlaceholder}
              onChange={(e) => setNewSport(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustom();
                }
              }}
            />
            <Button type="button" variant="secondary" className="shrink-0 gap-1" disabled={!newSport.trim()} onClick={addCustom}>
              <Plus className="size-4" /> {t.sport.customAdd}
            </Button>
          </div>
        )}
        <p className="mt-1.5 text-xs text-muted">{t.sport.customHint}</p>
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
            // A typed but not yet added sport counts too.
            const ownSports = normalizeCustomSports([...custom, newSport]);
            const next: SportProfile = {
              sport_types: types,
              sport_type: combined,
              custom_sports: ownSports,
              sport_goal: goal.trim() || null,
              sport_goal_date: date || null,
              sport_note: note.trim() || null,
            };
            const res = await saveSportAction(next);
            setStatus(res.ok ? "saved" : "error");
            if (res.ok) {
              setSaved(next);
              setCustom(ownSports);
              setNewSport("");
            }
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
