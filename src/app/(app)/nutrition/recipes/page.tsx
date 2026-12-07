import Link from "next/link";
import { BookOpen, ChevronRight, Clock, Plus, Star } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { listRecipes } from "@/lib/data/recipes";
import { recipeNutrition } from "@/lib/nutrition/recipe";
import { formatNumber } from "@/lib/format";
import { RECIPE_TAGS, matchesFilters, recipeInsights, type RecipeTag } from "@/lib/recipes/insights";
import { ideaIngredients, listRecipeIdeas } from "@/lib/recipes/catalog";
import { currentGapKeys } from "@/lib/recipes/gap-keys";
import { fitsGoal, goalLimits } from "@/lib/recipes/goal-fit";
import { FAMILY_SERVINGS } from "@/lib/recipes/thermomix-format";
import { getGoalOn } from "@/lib/data";
import { ARTICLES } from "@/lib/learn/articles";
import { getToday } from "@/lib/auth";
import { TagPills } from "@/components/recipe-insights";
import { Card, EmptyState, Page, PageHeader, SegmentLinks, buttonClass, cx } from "@/components/ui";

/** Kind filters (own goal, kitchen gadget, family, quick) come first, then the nutrient tags. */
const KINDS = ["goal", "tm", "airfryer", "family", "quick"] as const;
/** "Quick" = ready in at most this many minutes. */
const QUICK_MINUTES = 15;
type Kind = (typeof KINDS)[number];
const FILTERS = [...KINDS, "gaps", ...RECIPE_TAGS] as const;
type Filter = (typeof FILTERS)[number];

function parseFilters(raw: string | string[] | undefined): Filter[] {
  const s = Array.isArray(raw) ? raw.join(",") : (raw ?? "");
  return [...new Set(s.split(",").filter((x): x is Filter => (FILTERS as readonly string[]).includes(x)))];
}

type Tab = "mine" | "ideas";

function href(tab: Tab, filters: Filter[]): string {
  const q = [tab === "ideas" ? "tab=ideas" : "", filters.length ? `f=${filters.join(",")}` : ""].filter(Boolean).join("&");
  return q ? `/nutrition/recipes?${q}` : "/nutrition/recipes";
}

function toggleHref(tab: Tab, active: Filter[], f: Filter | null): string {
  const next = f === null ? [] : active.includes(f) ? active.filter((x) => x !== f) : [...active, f];
  return href(tab, next);
}

export default async function RecipesPage({ searchParams }: PageProps<"/nutrition/recipes">) {
  const { t, locale } = await getI18n();
  const r = t.recipeIdeas;
  const sp = await searchParams;
  const filters = parseFilters(sp.f);
  const [recipes, gapKeys, goal] = await Promise.all([listRecipes(), currentGapKeys(), getToday().then((d) => getGoalOn(d))]);
  // Without own recipes the ideas are the useful start; otherwise the user's own list comes first.
  const tab: Tab = sp.tab === "ideas" || (sp.tab !== "mine" && recipes.length === 0) ? "ideas" : "mine";

  const mine = recipes.map((rec) => {
    const n = recipeNutrition(rec.ingredients, rec.cooked_weight_g);
    const perServing =
      rec.servings && rec.servings > 0 ? { energy_kcal: n.total.energy_kcal !== undefined ? n.total.energy_kcal / rec.servings : undefined, protein_g: n.total.protein_g !== undefined ? n.total.protein_g / rec.servings : undefined } : null;
    const kinds: Kind[] = [];
    if (perServing && fitsGoal(perServing, goal)) kinds.push("goal");
    if (/thermomix|varoma/i.test(rec.notes ?? "")) kinds.push("tm");
    if (/airfryer|heißluftfritteuse|air fryer/i.test(rec.notes ?? "")) kinds.push("airfryer");
    if ((rec.servings ?? 0) >= FAMILY_SERVINGS) kinds.push("family");
    return { rec, n, kinds, ins: recipeInsights(rec.ingredients, rec.cooked_weight_g, rec.servings) };
  });
  const ideas = listRecipeIdeas(locale).map((idea) => {
    const ings = ideaIngredients(idea);
    const n = recipeNutrition(ings, idea.cookedWeightG);
    const perServing = { energy_kcal: n.total.energy_kcal !== undefined ? n.total.energy_kcal / idea.servings : undefined, protein_g: n.total.protein_g !== undefined ? n.total.protein_g / idea.servings : undefined };
    const kinds: Kind[] = [];
    if (fitsGoal(perServing, goal)) kinds.push("goal");
    if (idea.thermomix) kinds.push("tm");
    if (idea.airfryer) kinds.push("airfryer");
    if (idea.family) kinds.push("family");
    if (idea.minutes <= QUICK_MINUTES) kinds.push("quick");
    return { idea, n, kinds, ins: recipeInsights(ings, idea.cookedWeightG, idea.servings) };
  });
  const matches = (m: { kinds: Kind[]; ins: Parameters<typeof matchesFilters>[0] }) =>
    filters.every((f) => ((KINDS as readonly string[]).includes(f) ? m.kinds.includes(f as Kind) : matchesFilters(m.ins, [f], gapKeys)));
  const mineShown = mine.filter(matches);
  const ideasShown = ideas.filter(matches);
  const chips: Filter[] = [...(goal ? KINDS : KINDS.filter((k) => k !== "goal")), ...(gapKeys.length ? ["gaps" as const] : []), ...RECIPE_TAGS];
  const limits = goal ? goalLimits(goal) : null;
  const label = (f: Filter) => (f === "gaps" ? r.gapsTag : (KINDS as readonly string[]).includes(f) ? r.kinds[f as Kind] : r.tags[f as RecipeTag]);
  const why = (f: Filter) => {
    if (f === "gaps") return gapKeys.length ? fmt(r.gapsWhy, { list: gapKeys.map((k) => t.nutrients[k]).join(", ") }) : r.noGaps;
    if (f === "goal") return limits ? fmt(r.kindWhy.goal, { kcal: formatNumber(limits.kcal, locale), protein: formatNumber(limits.protein, locale) }) : r.kindWhy.noGoal;
    if (f === "tm" || f === "family" || f === "airfryer" || f === "quick") return r.kindWhy[f];
    return r.tagWhy[f as RecipeTag];
  };

  return (
    <Page>
      <PageHeader
        title={t.recipes.title}
        back={{ href: "/nutrition", label: t.nutrition.title }}
        action={
          <Link href="/nutrition/recipes/new" className={buttonClass("primary", "sm")}>
            <Plus className="size-4" /> {t.recipes.new}
          </Link>
        }
      />

      <SegmentLinks
        className="mb-3"
        items={[
          { href: href("mine", filters), label: `${r.tabMine} (${mineShown.length})`, active: tab === "mine" },
          { href: href("ideas", filters), label: `${r.tabIdeas} (${ideasShown.length})`, active: tab === "ideas" },
        ]}
      />

      {tab === "ideas" && filters.length === 0 && (
        <section className="mb-4" aria-label={t.articles.title}>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="inline-flex items-center gap-1.5 text-[15px] font-medium">
              <BookOpen className="size-4 text-accent" /> {t.articles.title}
            </h2>
            <span className="text-xs text-faint">{t.articles.hint}</span>
          </div>
          <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {ARTICLES.map((a) => (
              <Link
                key={a.slug}
                href={`/nutrition/recipes/wissen/${a.slug}`}
                className="flex w-[200px] shrink-0 snap-start flex-col rounded-2xl border border-line bg-surface p-3 hover:bg-surface-2/60"
              >
                <span className="text-[11px] uppercase tracking-wide text-faint">{t.learn.topics[a.topic]}</span>
                <span className="mt-0.5 line-clamp-2 text-[14px] font-medium leading-snug">{a[locale].title}</span>
                <span className="mt-1 line-clamp-2 text-xs leading-snug text-muted">{a[locale].teaser}</span>
                <span className="mt-auto inline-flex items-center gap-0.5 pt-2 text-xs text-accent">
                  {fmt(t.articles.readTime, { n: a.minutes })} <ChevronRight className="size-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <nav aria-label={r.filter} className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Link
          href={toggleHref(tab, filters, null)}
          className={cx("shrink-0 rounded-full border px-3.5 py-1.5 text-sm", filters.length === 0 ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-muted")}
        >
          {r.all}
        </Link>
        {chips.map((f) => {
          const on = filters.includes(f);
          return (
            <Link
              key={f}
              href={toggleHref(tab, filters, f)}
              aria-pressed={on}
              className={cx(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap",
                on ? "border-accent bg-accent text-accent-ink" : f === "gaps" || (KINDS as readonly string[]).includes(f) ? "border-accent/50 bg-accent/10 text-text" : "border-line bg-surface text-muted",
              )}
            >
              {label(f)}
            </Link>
          );
        })}
      </nav>

      {filters.length > 0 && (
        <Card className="mb-4 space-y-2 py-3">
          {filters.map((f) => (
            <p key={f} className="text-[13px] leading-snug text-muted">
              <span className="font-medium text-text">{label(f)}:</span>{" "}
              {why(f)}
            </p>
          ))}
        </Card>
      )}

      <div className="space-y-5">
        {tab === "mine" && (
        <section>
          {recipes.length === 0 ? (
            <Card>
              <EmptyState>{t.recipes.empty}</EmptyState>
              <p className="text-center text-xs text-faint">{t.recipes.viaClaude}</p>
            </Card>
          ) : mineShown.length === 0 ? (
            <p className="px-1 text-sm text-muted">{r.noMineMatch}</p>
          ) : (
            <Card className="p-0">
              <ul className="divide-y divide-line">
                {mineShown.map(({ rec, n, ins }) => {
                  // Same unit as the ideas (per serving) when the recipe says how many servings it makes.
                  const perServing = rec.servings && rec.servings > 0 && n.total.energy_kcal !== undefined ? n.total.energy_kcal / rec.servings : null;
                  const kcal = perServing ?? n.per100g.energy_kcal ?? null;
                  return (
                  <li key={rec.id}>
                    <Link href={`/nutrition/recipes/${rec.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 truncate text-[15px]">
                          {rec.is_favorite && <Star className="size-3.5 shrink-0 fill-carbs text-carbs" />}
                          <span className="truncate">{rec.name}</span>
                        </div>
                        <div className="num text-xs text-muted">
                          {fmt(t.recipes.ingredientCount, { n: rec.ingredients.length })} · {formatNumber(n.totalWeightG, locale)} g
                        </div>
                        <TagPills tags={ins.tags} t={t} highlight={filters} />
                      </div>
                      <div className="text-right">
                        <div className="num text-sm">{kcal !== null ? formatNumber(kcal, locale) : "–"}</div>
                        <div className="text-[10px] text-faint">{perServing !== null ? r.kcalPerServing : "kcal/100 g"}</div>
                      </div>
                    </Link>
                  </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </section>
        )}

        {tab === "ideas" && (
        <section>
          {ideasShown.length === 0 ? (
            <p className="px-1 text-sm text-muted">{r.noMatch}</p>
          ) : (
            <Card className="p-0">
              <ul className="divide-y divide-line">
                {ideasShown.map(({ idea, n, ins }) => {
                  const kcal = n.total.energy_kcal !== undefined ? n.total.energy_kcal / idea.servings : null;
                  const protein = n.total.protein_g !== undefined ? n.total.protein_g / idea.servings : null;
                  return (
                    <li key={idea.slug}>
                      <Link href={`/nutrition/recipes/ideas/${idea.slug}${filters.length ? `?f=${filters.join(",")}` : ""}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] leading-snug">{idea.name}</div>
                          <div className="num mt-0.5 flex items-center gap-1 text-xs text-muted">
                            <Clock className="size-3" /> {fmt(r.minutes, { n: idea.minutes })}
                            {protein !== null && <> · {formatNumber(protein, locale)} g {t.nutrients.protein_g}</>}
                            {idea.family && <> · {fmt(r.servings, { n: idea.servings })}</>}
                            {idea.thermomix && <> · Thermomix</>}
                            {idea.airfryer && <> · Airfryer</>}
                          </div>
                          <TagPills tags={ins.tags} t={t} highlight={filters} />
                        </div>
                        <div className="text-right">
                          <div className="num text-sm">{kcal !== null ? formatNumber(kcal, locale) : "–"}</div>
                          <div className="text-[10px] text-faint">{r.kcalPerServing}</div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
          <p className="mt-2 px-1 text-[11px] leading-snug text-faint">
            {r.ideasHint} {r.source}.
          </p>
        </section>
        )}
      </div>
    </Page>
  );
}
