"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { BookPlus, Check, ChefHat, Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import type { MealSlot } from "@/lib/data/types";
import { useMeals } from "@/components/meals-context";
import { formatNumber } from "@/lib/format";
import { renderStep, scaleAmount } from "@/lib/recipes/thermomix-format";
import { Button, Card, Field, Input, Notice, SectionTitle, Select, buttonClass, cx } from "@/components/ui";
import { adoptRecipeIdeaAction, cookIdeaAction } from "../../actions";

interface Props {
  slug: string;
  baseServings: number;
  maxServings: number;
  thermomix: boolean;
  ingredients: { key: string; name: string; amount_g: number }[];
  /** Weight of the finished dish for baseServings (estimated or raw). */
  dishWeightG: number;
  cookedIsEstimate: boolean;
  steps: string[];
  stepSettings: (string | null)[];
  existingId: string | null;
  today: string;
}

/** Servings stepper, scaled ingredients and steps, adopt button and "cooked & eaten" logging. */
export function IdeaCook(p: Props) {
  const { t, locale } = useI18n();
  const r = t.recipeIdeas;
  const meals = useMeals();
  const [servings, setServings] = useState(p.baseServings);
  const f = servings / p.baseServings;
  const dish = Math.round(p.dishWeightG * f);
  const portion = Math.round(dish / servings / 5) * 5;
  const [eaten, setEaten] = useState("");
  const [pot, setPot] = useState("");
  const [meal, setMeal] = useState<MealSlot>(meals.slots.some((s) => s.key === "lunch") ? "lunch" : meals.slots[0].key);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; recipeId?: string } | null>(null);
  const tooBig = p.thermomix && servings > p.baseServings;

  const num = (s: string) => Number(s.replace(",", "."));

  return (
    <>
      <Card>
        <SectionTitle
          action={
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="secondary" aria-label="−" disabled={servings <= 1} onClick={() => setServings((n) => Math.max(1, n - 1))}>
                <Minus className="size-4" />
              </Button>
              <span className="num w-8 text-center text-lg font-medium">{servings}</span>
              <Button type="button" size="sm" variant="secondary" aria-label="+" disabled={servings >= p.maxServings} onClick={() => setServings((n) => Math.min(p.maxServings, n + 1))}>
                <Plus className="size-4" />
              </Button>
            </div>
          }
        >
          {r.forHowMany}
        </SectionTitle>
        {tooBig && (
          <p className="mt-2 text-[13px] leading-snug text-muted">{fmt(r.tmTooBig, { n: p.baseServings })}</p>
        )}
        <div className="mt-4">
          <SectionTitle>{r.ingredients}</SectionTitle>
        </div>
        <ul className="space-y-1.5 text-[15px]">
          {p.ingredients.map((i) => (
            <li key={i.key} className="flex justify-between gap-3">
              <span className="min-w-0">{i.name}</span>
              <span className="num shrink-0 text-muted">{formatNumber(scaleAmount(i.amount_g, f), locale)} g</span>
            </li>
          ))}
        </ul>
        <p className="num mt-3 text-[13px] text-muted">{fmt(r.dishWeight, { dish: formatNumber(dish, locale), portion: formatNumber(portion, locale) })}</p>
        {p.cookedIsEstimate && <p className="mt-1 text-[11px] leading-snug text-faint">{r.cookedEstimate}</p>}
      </Card>

      <Card>
        <SectionTitle>{r.steps}</SectionTitle>
        <ol className="list-decimal space-y-2.5 pl-5 text-[15px] leading-snug marker:text-muted">
          {p.steps.map((s, i) => (
            <li key={i}>
              {renderStep(s, f)}
              {p.stepSettings[i] && (
                <span className="num mt-1 block w-fit rounded-md bg-accent/10 px-2 py-0.5 text-[13px] font-medium text-text">{p.stepSettings[i]}</span>
              )}
            </li>
          ))}
        </ol>
        {p.thermomix && <p className="mt-3 text-[11px] leading-snug text-faint">{r.tmHint}</p>}
      </Card>

      <Card>
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5">
            <ChefHat className="size-4" /> {r.cookedTitle}
          </span>
        </SectionTitle>
        <p className="mb-3 text-[13px] leading-snug text-muted">{r.cookedHint}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={r.eatenLabel}>
            <Input inputMode="decimal" placeholder={String(portion)} value={eaten} onChange={(e) => setEaten(e.target.value)} />
          </Field>
          <Field label={r.potLabel} hint={r.potHint}>
            <Input inputMode="decimal" placeholder={String(dish)} value={pot} onChange={(e) => setPot(e.target.value)} />
          </Field>
        </div>
        <Field label={r.meal} className="mt-3">
          <Select value={meal} onChange={(e) => setMeal(e.target.value as MealSlot)}>
            {meals.slots.map(({ key }) => (
              <option key={key} value={key}>
                {meals.name(key)}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          className="mt-3 w-full"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setStatus(null);
              const eatenG = eaten.trim() ? num(eaten) : portion;
              const potG = pot.trim() ? num(pot) : null;
              const res = await cookIdeaAction({ slug: p.slug, servings, eatenG, meal, date: p.today, potG });
              setStatus(res.ok ? { ok: true, recipeId: res.recipeId } : { ok: false });
              if (res.ok) setEaten("");
            })
          }
        >
          <Check className="size-4" /> {r.logPortion}
        </Button>
        {status && (
          <div className="mt-2">
            {status.ok ? (
              <Notice tone="success">
                {r.logged}{" "}
                <Link href={`/nutrition/recipes/${status.recipeId}`} className="underline">
                  {r.open}
                </Link>
              </Notice>
            ) : (
              <Notice tone="error">{t.common.error}</Notice>
            )}
          </div>
        )}
      </Card>

      {p.existingId ? (
        <Link href={`/nutrition/recipes/${p.existingId}`} className={cx(buttonClass("secondary"), "w-full")}>
          {r.alreadyMine} · {r.open}
        </Link>
      ) : (
        <AdoptWithServings slug={p.slug} servings={servings} label={r.adopt} hint={r.adoptHint} />
      )}
    </>
  );
}

function AdoptWithServings({ slug, servings, label, hint }: { slug: string; servings: number; label: string; hint: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <div>
      <Button
        variant="secondary"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(false);
            // Redirects to the new recipe on success.
            const res = await adoptRecipeIdeaAction(slug, servings);
            if (res && !res.ok) setError(true);
          })
        }
      >
        <BookPlus className="size-4" /> {label}
      </Button>
      <p className="mt-1.5 text-center text-xs text-faint">{hint}</p>
      {error && (
        <div className="mt-2">
          <Notice tone="error">{t.common.error}</Notice>
        </div>
      )}
    </div>
  );
}
