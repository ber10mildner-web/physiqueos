"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import type { FoodCandidate } from "@/lib/food-sources/types";
import type { MealSlot } from "@/lib/data/types";
import { PLAN_AHEAD_DAYS, addDays } from "@/lib/dates";
import { useMeals } from "@/components/meals-context";
import { visibleMeals } from "@/lib/nutrition/meal-slots";
import { Card, Field, Input, Select, cx } from "@/components/ui";
import { FoodSearch } from "./food-search";
import { BarcodeTab } from "./barcode-tab";
import { FoodForm } from "./food-form";
import { FoodSheet } from "./food-sheet";
import { RecipePicker } from "./recipe-picker";
import { LabelViaClaude } from "./label-via-claude";
import { claudeLink } from "@/lib/claude-link";
import { claudeLabelPrompt } from "@/lib/nutrition/claude-log-prompt";
import { logRecipe } from "../recipes/actions";

export type Tab = "search" | "scan" | "recipes" | "manual";

export function AddFood({
  initialTab,
  initialMeal,
  date: initialDate,
  today,
  recent,
  favorites,
  recipes,
  initialQuery,
  initialFood,
  initialAmount,
}: {
  initialQuery?: string;
  /** Opens the amount sheet for this food right away (e.g. from a nutrient hint). */
  initialFood?: FoodCandidate | null;
  initialAmount?: number;
  initialTab: Tab;
  initialMeal: MealSlot;
  date: string;
  today: string;
  recent: FoodCandidate[];
  favorites: FoodCandidate[];
  recipes: FoodCandidate[];
}) {
  const { t, locale } = useI18n();
  const meals = useMeals();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [meal, setMeal] = useState<MealSlot>(initialMeal);
  const [date, setDate] = useState(initialDate);
  const [selected, setSelected] = useState<FoodCandidate | null>(initialFood ?? null);
  const [draft, setDraft] = useState<Partial<FoodCandidate> | null>(null);

  const tabs: { id: Tab; label: string }[] = [
    { id: "search", label: t.addFood.tabSearch },
    { id: "scan", label: t.addFood.tabScan },
    { id: "recipes", label: t.recipes.title },
    { id: "manual", label: t.addFood.tabManual },
  ];

  /** Opens the manual form prefilled (e.g. barcode not found, or incomplete data). */
  const openManual = (prefill: Partial<FoodCandidate>) => {
    setSelected(null);
    setDraft(prefill);
    setTab("manual");
  };
  /** Nutrition label photo: read for free by the user's own Claude through the Visely connector. */
  const labelHref = (barcode: string | null) => claudeLink(claudeLabelPrompt({ date, meal, mealName: meals.name(meal), locale, barcode }));
  const hasValues = Boolean(draft?.nutrients && Object.keys(draft.nutrients).length);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.addFood.meal}>
          <Select value={meal} onChange={(e) => setMeal(e.target.value as MealSlot)}>
            {visibleMeals(meals.slots, [initialMeal]).map((m) => (
              <option key={m} value={m}>
                {meals.name(m)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.addFood.date}>
          <Input type="date" value={date} max={addDays(today, PLAN_AHEAD_DAYS)} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-surface p-1" role="tablist">
        {tabs.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            type="button"
            onClick={() => setTab(x.id)}
            className={cx("h-10 rounded-xl text-sm font-medium transition", tab === x.id ? "bg-surface-3 text-text" : "text-muted")}
          >
            {x.label}
          </button>
        ))}
      </div>

      {tab === "search" && <FoodSearch recent={recent} favorites={favorites} onSelect={setSelected} initialQuery={initialQuery} />}
      {tab === "recipes" && <RecipePicker recipes={recipes} onSelect={setSelected} />}
      {tab === "scan" && (
        <BarcodeTab
          onFound={setSelected}
          onNotFound={(barcode) => openManual({ barcode })}
          labelHref={labelHref}
        />
      )}
      {tab === "manual" && (
        <FoodForm
          key={JSON.stringify(draft)}
          initial={draft}
          onSubmit={setSelected}
          top={
            !hasValues ? (
              <Card>
                <LabelViaClaude showHint href={labelHref(draft?.barcode ?? null)} />
              </Card>
            ) : null
          }
        />
      )}

      {selected && (
        <FoodSheet
          food={selected}
          meal={meal}
          date={date}
          onClose={() => setSelected(null)}
          onComplete={(f) => (f.source === "recipe" ? router.push(`/nutrition/recipes/${f.id}`) : openManual(f))}
          onLogged={() => router.push(`/nutrition?date=${date}`)}
          onSubmit={selected.source === "recipe" ? (g) => logRecipe(selected.id!, g, meal, date) : undefined}
          initialAmount={selected === initialFood ? initialAmount : undefined}
        />
      )}
    </div>
  );
}
