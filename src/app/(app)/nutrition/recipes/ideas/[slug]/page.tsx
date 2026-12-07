import { notFound } from "next/navigation";
import { Clock, CookingPot, Users } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { listRecipes } from "@/lib/data/recipes";
import { recipeNutrition } from "@/lib/nutrition/recipe";
import { PRIMARY_NUTRIENTS, type NutrientMap } from "@/lib/nutrition/nutrients";
import { formatNumber, formatNutrient } from "@/lib/format";
import { MAX_IDEA_SERVINGS, getRecipeIdea, ideaIngredients, ideaStepTemplates } from "@/lib/recipes/catalog";
import { recipeInsights } from "@/lib/recipes/insights";
import { currentGapKeys } from "@/lib/recipes/gap-keys";
import { RecipeInsightsCard } from "@/components/recipe-insights";
import { getToday } from "@/lib/auth";
import { Card, Page, PageHeader, SectionTitle } from "@/components/ui";
import { IdeaCook } from "./idea-cook";

export default async function RecipeIdeaPage({ params, searchParams }: PageProps<"/nutrition/recipes/ideas/[slug]">) {
  const { slug } = await params;
  const { f } = await searchParams;
  const { t, locale } = await getI18n();
  const r = t.recipeIdeas;
  const idea = getRecipeIdea(slug, locale);
  if (!idea) notFound();
  const [mine, gapKeys, today] = await Promise.all([listRecipes(), currentGapKeys(), getToday()]);
  const existing = mine.find((m) => m.name.trim().toLowerCase() === idea.name.toLowerCase());

  const ings = ideaIngredients(idea);
  const n = recipeNutrition(ings, idea.cookedWeightG);
  const insights = recipeInsights(ings, idea.cookedWeightG, idea.servings);
  const perServing: NutrientMap = Object.fromEntries(Object.entries(n.total).map(([k, v]) => [k, v / idea.servings]));
  const servingG = Math.round(n.totalWeightG / idea.servings / 5) * 5;
  const back = typeof f === "string" && f ? `/nutrition/recipes?tab=ideas&f=${encodeURIComponent(f)}` : "/nutrition/recipes?tab=ideas";

  return (
    <Page>
      <PageHeader title={idea.name} back={{ href: back, label: t.recipes.title }} wrapTitle />
      <div className="-mt-3 mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" /> {fmt(r.minutes, { n: idea.minutes })}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" /> {idea.servings === 1 ? r.oneServing : fmt(r.servings, { n: idea.servings })}
        </span>
        <span className="num">{fmt(r.servingWeight, { g: formatNumber(servingG, locale) })}</span>
        {idea.thermomix && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[12px] text-text">
            <CookingPot className="size-3.5" /> Thermomix
          </span>
        )}
        {idea.airfryer && (
          <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[12px] text-text">
            <CookingPot className="size-3.5" /> Airfryer
          </span>
        )}
      </div>

      <div className="space-y-4">
        <Card>
          <SectionTitle>{r.nutrition}</SectionTitle>
          <div className="grid grid-cols-5 gap-1 text-center">
            {PRIMARY_NUTRIENTS.map((key) => (
              <div key={key}>
                <div className="num text-[15px] font-medium">{perServing[key] !== undefined ? formatNutrient(key, perServing[key]!, locale, false) : "–"}</div>
                <div className="text-[11px] leading-tight text-muted">{key === "energy_kcal" ? "kcal" : t.nutrients[key]}</div>
              </div>
            ))}
          </div>
        </Card>

        <RecipeInsightsCard insights={insights} t={t} perServing={perServing} gapKeys={gapKeys} />

        <IdeaCook
          slug={idea.slug}
          baseServings={idea.servings}
          maxServings={idea.thermomix ? idea.servings * 2 : MAX_IDEA_SERVINGS}
          thermomix={idea.thermomix}
          ingredients={idea.ingredients.map((i, idx) => ({ key: `${idx}-${i.food.source_id ?? ""}`, name: i.food.name, amount_g: i.amount_g }))}
          dishWeightG={n.totalWeightG}
          cookedIsEstimate={idea.cookedWeightG !== null}
          steps={ideaStepTemplates(idea.slug, locale)}
          stepSettings={idea.stepSettings}
          existingId={existing?.id ?? null}
          today={today}
        />
        <p className="text-center text-[11px] text-faint">
          {r.source}
          {idea.thermomix && <> · {r.tmTrademark}</>}
        </p>
      </div>
    </Page>
  );
}
